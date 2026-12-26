---
name: "SparkV1.1-50M"
source: https://huggingface.co/rusting-studio/SparkV1.1-50M
created: 2026-12-23T18:19:42.000Z
license: apache-2.0
pipeline_tag: text-generation
language:
  - en
tags:
  - rust
  - rustingbrain
  - small-language-model
  - mixture-of-recursions
  - n-gram-memory
  - gguf
---
**SparkV1.1** is an English chat model with 50.02M core parameters and 30.01M learned lookup values. We trained it on a single RTX 3060 for **2.024 billion token positions**, then tuned it on 95,957 examples.

![SparkV1.1 on one RTX 3060. About 27.3 hours of training steps and 711 PFLOP of estimated parameter work. Mean validation loss fell from 4.036 to 2.849.](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/03cc86cdc88102100d96af1d65c59eb237346051/./compute.png)

[Run the model](#run-with-rustingstrata) · [Benchmark results](#benchmark-results) · [Architecture](#architecture) · [Training code](https://github.com/RustingStudio/SparkTraining/tree/main/models/spark-v1.1-50m) · [Per-item scores](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/main/items.csv)

## Training budget

**27.3 hours** covers the 500,139 training updates that produced these weights. We reconstructed the time from the token count and throughput logged at each step. The full research project took longer. Data preparation, teacher generation, evaluation, repeated steps after restarts and other experiments are outside this figure.

| Stage | Token positions | Updates | Step time | Estimated PFLOP |
|---|---:|---:|---:|---:|
| Initial pretraining | 1,000,001,536 | 244,141 | 13.78 h | 349.7 |
| Continued pretraining | 1,024,000,000 | 250,000 | 13.31 h | 358.1 |
| Post-training · first pass | 6,757,015 | 4,679 | 10.8 min | 2.4 |
| Post-training · final pass | 2,574,999 | 1,319 | 3.5 min | 0.9 |

**About 711 PFLOP** means roughly 7.1 × 10¹⁷ floating-point operations for forward and backward passes. This estimate uses the router’s 50% repeat target. Actual routing, sequence padding and the training kernels affect the work the GPU executes.

<details>
<summary>Compute formula and counting conventions</summary>

We use six operations per weight per position as a rough estimate of matrix multiplication work during training. One PFLOP is 10¹⁵ operations. We did not measure hardware FLOP counters.

- **Pretraining comparison.** The size chart below uses the same convention as [SparkV1](https://huggingface.co/rusting-studio/SparkV1-10M-A7M). Multiplying 6 × 50,021,280 core parameters × 2,024,001,536 positions gives **607.5 PFLOP** before repeats.
- **Repeated blocks.** The four shared blocks contain 16,535,824 parameters. Counting another pass for half the positions gives 6 × (50,021,280 + 0.5 × 16,535,824) × 2,024,001,536 ≈ **707.9 PFLOP** for pretraining.
- **Post-training.** The two mixed chat and ranking stages added 5,431,592 positions in the main examples and 3,900,422 in alternative sequences, including their prompts. Applying the same approximation adds **3.3 PFLOP**. We counted unpadded sequences. Only some positions receive output supervision.

The estimates omit attention score products, lookup operations, optimizer work and other operations outside the parameter approximation. Stage values are rounded independently. Token positions include replay and repeated prompts.

</details>

### What changed after one billion tokens?

The first training mix included web text and synthetic prose generated with DeepSeek. We switched to a mix of FineWeb-Edu, lessons, other prose and replay. Mean validation loss rose from **2.931 to 3.060** over the next 51.2M positions. We increased replay and reduced the learning rate. Loss recovered and finished at **2.849**. The curve shows all 75 logged evaluations, averaging education, nonfiction and stories equally.

We froze the n-gram tables for both post-training stages. The first pass combined 74,858 ranking and chat examples. The final pass used 21,099 examples covering answer selection, reading, grammar, arithmetic and short conversations. Each stage ran for one epoch with an effective batch of 16 and up to 512 tokens per sequence.

## Run with RustingStrata

Use [RustingStrata](https://github.com/RustingStudio/RustingStrata) with support for the custom `spark11` architecture. From the RustingStrata directory, download one GGUF and launch chat.

```bash
hf download rusting-studio/SparkV1.1-50M SparkV1.1-50M-chat-F32.gguf --local-dir .
target/release/rustingstrata chat \
  --model ./SparkV1.1-50M-chat-F32.gguf \
  --gpu --temp 0
```

The model recognizes the user prefix `/think ` as a request for a worked answer. Each file includes the tokenizer, chat template, routing thresholds and n-gram tables. To use a smaller version, change the filename in both commands.

| Weights | Download size | Encoding |
|---|---:|---|
| [F32](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/main/SparkV1.1-50M-chat-F32.gguf) | 321.8 MB | Original inference weights |
| [F8](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/main/SparkV1.1-50M-chat-F8.gguf) | 81.9 MB | Scaled E4M3FN stored as bytes |
| [Q6_K](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/main/SparkV1.1-50M-chat-Q6_K.gguf) | 81.6 MB | Mixed 6-bit K blocks and floating point |
| [Q4_K](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/main/SparkV1.1-50M-chat-Q4_K.gguf) | 64.0 MB | Mixed 4-bit K blocks and floating point |

All four builds generated a reply on GPU in RustingStrata. F32 reproduces the original inference tensors exactly. We benchmarked the original checkpoint. The three smaller builds passed generation checks only. [Verify SHA-256 checksums](https://huggingface.co/rusting-studio/SparkV1.1-50M/blob/main/SHA256SUMS)

## Benchmark results

On the same **3,860 items across 13 tasks**, Spark scored **17.69** adjusted points and GPT-2 124M scored **16.48**. The difference was **+1.20 points** before rounding the individual scores. The paired 95% bootstrap interval spans **−1.98 to +4.31**, so the ordering is uncertain.

![Adjusted task mean against core size for eleven models. Circle size uses estimated pretraining compute before repeats.](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/03cc86cdc88102100d96af1d65c59eb237346051/./accuracy-size.png)

Circle radius grows logarithmically with estimated pretraining work. Diamonds mark missing estimates. The chart excludes Spark’s lookup tables and uses the **607.5 PFLOP** pretraining estimate before repeat passes. The training budget above includes repeat passes and both tuning stages.

### Where the models differ

Spark led GPT-2 on four tasks, tied on two and fell behind on seven. It scored **86% vs 71% on SciQ** and **18.12 vs 4.41 F1 on SQuAD**. GPT-2 led on grammar and physical common sense. On the original six tasks, GPT-2 averaged **42.30%** and Spark **41.53%**. Both scored zero on the 100 SVAMP arithmetic problems.

![Raw results on nine tasks for Spark 50M, Spark 10M, GPT-2, SmolLM2 Instruct and Qwen2.5 Instruct](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/03cc86cdc88102100d96af1d65c59eb237346051/./benchmarks.png)

**Answer bias matters.** Spark answered yes on 495 of 500 BoolQ questions. It got only 4 of 198 negative answers right. GPT-2 selected A throughout CommonsenseQA. Removing both tasks as an exploratory check gives **19.13 vs 19.09**. Short answers also have an advantage on SQuAD when a longer reply includes extra words.

<details>
<summary>Four more tasks and scores for all eleven models</summary>

![PIQA, OpenBookQA, WinoGrande and CommonsenseQA](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/03cc86cdc88102100d96af1d65c59eb237346051/./additional.png)

Each task reports accuracy (%) except SQuAD, which uses token F1. The raw mean gives each task equal weight.

| Model | Adjusted | Raw mean | SQuAD | SVAMP | BLiMP | COPA |
|---|---:|---:|---:|---:|---:|---:|
| Qwen2.5 0.5B Instruct | 33.51 | 52.42 | 15.08 | 12.00 | 84.17 | 73.00 |
| SmolLM2 135M | 24.58 | 45.70 | 7.19 | 1.00 | 89.17 | 66.00 |
| **SparkV1.1 50M** | **17.69** | **41.43** | **18.12** | **0.00** | **83.33** | **63.00** |
| SmolLM2 135M Instruct | 16.73 | 41.47 | 12.62 | 4.00 | 71.67 | 64.00 |
| GPT-2 | 16.48 | 40.00 | 4.41 | 0.00 | 90.83 | 64.00 |
| LFM2-350M | 14.29 | 39.61 | 11.84 | 15.00 | 86.67 | 52.00 |
| Pythia 70M | 12.77 | 37.70 | 2.95 | 2.00 | 82.50 | 61.00 |
| Pythia 31M | 7.09 | 34.61 | 1.69 | 2.00 | 71.67 | 54.00 |
| FineWeb 10M Base | 4.95 | 33.30 | 1.45 | 1.00 | 72.50 | 52.00 |
| SparkV1 10M | 4.29 | 33.13 | 3.06 | 2.00 | 50.83 | 51.00 |
| Pythia 14M | 3.65 | 32.69 | 1.06 | 2.00 | 62.50 | 52.00 |

| Model | ARC-Easy | ARC-Challenge | SciQ | OpenBookQA |
|---|---:|---:|---:|---:|
| Qwen2.5 0.5B Instruct | 62.20 | 36.00 | 92.00 | 24.00 |
| SmolLM2 135M | 62.20 | 32.00 | 82.00 | 21.80 |
| **SparkV1.1 50M** | **39.40** | **21.00** | **86.00** | **16.00** |
| SmolLM2 135M Instruct | 50.20 | 32.00 | 73.00 | 22.40 |
| GPT-2 | 42.20 | 18.00 | 71.00 | 16.40 |
| LFM2-350M | 36.20 | 24.00 | 60.00 | 15.40 |
| Pythia 70M | 37.40 | 21.00 | 62.00 | 12.60 |
| Pythia 31M | 37.00 | 16.00 | 58.00 | 13.00 |
| FineWeb 10M Base | 31.40 | 15.00 | 59.00 | 12.20 |
| SparkV1 10M | 34.20 | 15.00 | 37.00 | 18.40 |
| Pythia 14M | 32.80 | 18.00 | 53.00 | 13.80 |

| Model | BoolQ | HellaSwag | PIQA | WinoGrande | CommonsenseQA |
|---|---:|---:|---:|---:|---:|
| Qwen2.5 0.5B Instruct | 64.00 | 36.60 | 69.20 | 58.20 | 55.00 |
| SmolLM2 135M | 59.20 | 31.60 | 68.40 | 52.60 | 21.00 |
| **SparkV1.1 50M** | **61.00** | **23.60** | **57.40** | **51.80** | **18.00** |
| SmolLM2 135M Instruct | 42.80 | 30.60 | 65.60 | 52.20 | 18.00 |
| GPT-2 | 53.40 | 26.60 | 61.60 | 53.60 | 18.00 |
| LFM2-350M | 55.60 | 27.80 | 58.20 | 50.20 | 22.00 |
| Pythia 70M | 56.20 | 22.80 | 58.20 | 53.40 | 18.00 |
| Pythia 31M | 51.60 | 24.20 | 52.20 | 50.60 | 18.00 |
| FineWeb 10M Base | 39.60 | 22.00 | 54.20 | 53.60 | 19.00 |
| SparkV1 10M | 58.40 | 24.80 | 55.20 | 50.80 | 30.00 |
| Pythia 14M | 42.20 | 23.60 | 55.20 | 50.80 | 18.00 |

</details>

<details>
<summary>Scoring method, uncertainty and additional checks</summary>

[Download the scores for all 3,860 items](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/main/items.csv). The CSV records each task, source row or ID, chance baseline and per-model score from 0 to 1. We kept the other ten models’ archived results and evaluated SparkV1.1 on the same questions.

- **Adjusted index.** Average each model’s scores within each task. For choice and grammar tasks use `100 × (mean score − mean chance) / (1 − mean chance)`. Keep negative results. SVAMP accuracy and SQuAD F1 enter directly on a 0–100 scale. Average the 13 task scores equally. This is a local development metric.
- **Zero-shot ranking.** We sum candidate log probabilities without chat formatting or generated reasoning. Ties go to the first option. CommonsenseQA ranks letters. WinoGrande scores the suffix after each fill. BLiMP requires the grammatical sentence to score strictly higher. Spark uses a 512-token evaluation window and trims long prefixes from the left.
- **Generation.** We use greedy decoding with the model’s chat format or a base-model prompt. SparkV1.1 uses thinking mode. We score the final answer after a completed leading think block. SQuAD allows 64 generated tokens and uses the best normalized token F1 across references. SVAMP allows 32 tokens and checks the last decimal number for exact numeric equality. Missing answers and unfinished think blocks fail the math test.
- **Uncertainty.** We drew 4,000 paired bootstrap samples within tasks, grouping SQuAD by article, with seed 31011. The interval holds the task list fixed and omits uncertainty from model selection and repeated development.
- **Other samples.** On 1,080 additional questions with different IDs across nine ranking tasks, Spark got 552 correct and GPT-2 got 508. On a separate 840-item check previously used in development, Spark got 439 and GPT-2 got 444. Neither check enters the chart.

</details>

<details>
<summary>Datasets, sampling and training overlap</summary>

**Development history.** We used public results to guide experiments and selected SQuAD after seeing earlier Spark results. Spark received supervised examples from training splits of evaluated datasets, including SciQ, ARC-Challenge, CommonsenseQA, COPA, BoolQ and SQuAD. GPT-2 is a base model. This comparison combines architecture, training data and tuning effects.

**Existing samples.** We retained 500 items each from [ARC-Easy](https://huggingface.co/datasets/allenai/ai2_arc) test, [OpenBookQA](https://huggingface.co/datasets/allenai/openbookqa) test, [PIQA](https://huggingface.co/datasets/ybisk/piqa) validation, [HellaSwag](https://huggingface.co/datasets/Rowan/hellaswag) validation, [WinoGrande XL](https://huggingface.co/datasets/allenai/winogrande) validation and [BoolQ](https://huggingface.co/datasets/google/boolq) validation. [SQuAD 1.1](https://rajpurkar.github.io/SQuAD-explorer/) covers five questions from each of 48 development articles, selected with seed 2801 and a 376-token prompt limit under both Spark tokenizers.

**Additional samples.** We used all 100 [COPA](https://huggingface.co/datasets/aps/super_glue) validation items and 100 each from [ARC-Challenge](https://huggingface.co/datasets/allenai/ai2_arc) test, [CommonsenseQA](https://huggingface.co/datasets/tau/commonsense_qa) validation, [SciQ](https://huggingface.co/datasets/allenai/sciq) test with passages and [SVAMP](https://github.com/arkilpatel/SVAMP/blob/main/SVAMP.json). We also took 20 pairs from each of six [BLiMP](https://huggingface.co/datasets/nyu-mll/blimp) agreement subsets. We selected the lowest SHA-256 digests of the UTF-8 string `29/task/zero-based-row`, using the task names in the CSV and the subset name for BLiMP. All models received the same rows.

**Overlap.** An earlier text screen flagged 105 possible matches against available Spark sources and larger source pools. We kept the original evaluation items for every model. Generic phrases can match by accident, and the screen can miss paraphrases. Exposure in pretraining or third-party models remains uncertain.

</details>

## Architecture

Spark uses ten blocks of width 512 with dense SwiGLU layers of width 2,208. It combines Gated DeltaNet, local attention with a 1,024-token window and global multi-head latent attention. The router can send tokens through the middle four blocks a second time. Eight bigram and trigram tables supply local features.

The model stores **80,031,424 learned values** including the tables. SparkV1.1 uses a dense 50.02M core and a 16,384-entry tokenizer.

![SparkV1.1 dense blocks, depth router, attention and n-gram tables](https://huggingface.co/rusting-studio/SparkV1.1-50M/resolve/03cc86cdc88102100d96af1d65c59eb237346051/./architecture.png)

[Open the vector diagram](https://huggingface.co/rusting-studio/SparkV1.1-50M/blob/03cc86cdc88102100d96af1d65c59eb237346051/./architecture.svg)

## Limitations

Spark can repeat itself, lose track of corrections, invent facts and give incorrect arithmetic even with a worked explanation. We pretrained with 2,048-token sequences. The runtime accepts up to 32,768 positions, but recall over long inputs remains unreliable.

## Code and license

[SparkTraining](https://github.com/RustingStudio/SparkTraining/tree/main/models/spark-v1.1-50m) includes the SparkV1.1 architecture, tokenizer, pretraining schedule and both post-training stages. The repository includes small examples for CPU and CUDA. Bring your own training data to run the full recipe.

Uses RustingBrain by Vasyl Trefilov.

[Apache 2.0 weights](https://huggingface.co/rusting-studio/SparkV1.1-50M/blob/main/LICENSE) · [Spark collection](https://huggingface.co/collections/rusting-studio/spark)
