---
name: "SparkV1-10M-A7M"
source: https://huggingface.co/rusting-studio/SparkV1-10M-A7M
created: 2026-12-21T01:21:33.000Z
pipeline_tag: text-generation
license: apache-2.0
language:
  - en
tags:
  - gguf
  - rust
  - rustingbrain
  - small-language-model
  - mixture-of-recursions
  - mixture-of-experts
  - n-gram-memory
---
How close can a language model trained on one RTX 3060 get to GPT-2? On 3,000 multiple-choice questions, **SparkV1 Chat answered 1,209 correctly (40.3%)**. GPT-2 124M answered 1,269 correctly (42.3%).

SparkV1 is an experiment in short English conversations. Its chat model has **9.21M transformer parameters** and **16.79M learned n-gram values**. It reuses two blocks to give selected tokens more computation.

Spark is RustingStudio’s lightweight model tier. The weights predate the rename, so the model may still introduce itself as Kaze.

## Run with RustingStrata

[F32 · 104.5 MB](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/resolve/main/SparkV1-10M-A7M-chat-F32.gguf?download=true)　|　[F8 · 26.6 MB](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/resolve/main/SparkV1-10M-A7M-chat-F8.gguf?download=true)　|　[Q6_K · 23.3 MB](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/resolve/main/SparkV1-10M-A7M-chat-Q6_K.gguf?download=true)　|　[Q4_K · 16.9 MB](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/resolve/main/SparkV1-10M-A7M-chat-Q4_K.gguf?download=true)

SparkV1 runs on CPU with RustingStrata. Download one GGUF file and run this command from the download directory.

```bash
rustingstrata chat --model SparkV1-10M-A7M-chat-F32.gguf --temp 0
```

For F8, Q6_K or Q4_K, replace the filename with the one you downloaded. Use a build that accepts SparkV1’s 32,768-position metadata. If an older build rejects the context length, build [RustingStrata](https://github.com/RustingStudio/RustingStrata) from the current main branch.

Each file contains the weights, tokenizer, routing thresholds, n-gram tables and conversation template. **F32** preserves the benchmarked weights. **Q4_K** is the smallest download. Q6_K and Q4_K use mixed precision. F8 stores scaled E4M3FN values in I8 tensors. The smaller files passed conversion and generation checks. Their benchmark accuracy is unverified.

## Benchmarks

SparkV1 answered **144 more questions correctly than FineWeb 10M Base** (40.30% vs. 35.50%). BoolQ accounted for 94 of those 144. Spark had more training data and chat tuning.

LFM2-350M scored **40.57%**, eight answers ahead of Spark. Of the 870 questions where only one model was right, Spark got 431 and LFM2 got 439. That small overall gap gives neither model a clear lead on this sample.

![Transformer parameters, mean accuracy and estimated pretraining compute. SparkV1 Chat (9.21M) 40.3%, 104.5 PFLOP; FineWeb 10M Base (10.10M) 35.5%, 12.1 PFLOP; Pythia 14M (14.07M) 36.4%, 13,700 PFLOP; Pythia 31M (30.49M) 38.1%, 31,700 PFLOP; Pythia 70M (70.43M) 40.1%, 80,400 PFLOP; GPT-2 (124.44M) 42.3%, unknown; SmolLM2 135M (134.52M) 49.3%, 1,610,000 PFLOP; SmolLM2 135M Instruct (134.52M) 44.0%, 1,610,000 PFLOP; LFM2-350M (354.48M) 40.6%, 21,300,000 PFLOP; Qwen2.5 0.5B Instruct (494.03M) 52.4%, unknown.](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/resolve/c70025be317cb6917c977443cf28b220f76204bd/accuracy-size.png)

**How to read the chart.** Green highlights the direction of higher accuracy and fewer parameters. Circle radius grows logarithmically with estimated pretraining compute. Diamonds mark unknown budgets.

The size axis excludes Spark’s 16.79M learned n-gram values. Each token reads 128 of them. The chart compares pretraining compute only. Accuracy reflects each model’s final checkpoint.

**SparkV1 by task** · ARC-Easy 34.2%, OpenBookQA 18.4%, PIQA 55.2%, HellaSwag 24.8%, WinoGrande 50.8%, BoolQ 58.4%.

**Method.** We scored 500 questions per task with the same plain zero-shot prompts for every model. Our custom runner chose the answer with the highest summed log probability. Uniform random guessing averages 37.5%. Only OpenBookQA covers its full evaluation split.

**Limits of the comparison.** The chart includes pretrained and instruction-tuned models. Spark saw training examples from the same benchmark families. We filtered for overlap, but prior exposure remains possible. We also inspected these public samples during development and compared several checkpoints. The scores measure answer selection on a familiar sample. They tell us little about open-ended chat.

## Architecture

The 10M and A7M labels round the transformer size and active parameter count. The chat model uses about 6.84M active transformer weights per token, counting each shared block once. Including the n-gram tables, it stores about 26M learned values.

- **Mixture of Recursions.** Two of the six blocks can run up to three times. Learned gates decide which tokens continue.
- **Mixture of Experts.** Each loop block uses a shared expert and selects two of eight routed experts per token.
- **Context and memory.** Local attention, global latent attention and recurrent state process the conversation. Eight hashed tables supply learned patterns from pairs and triples of tokens. The tokenizer has 8,192 entries.

![SparkV1 Chat architecture showing the shared loop, routed experts and n-gram memory](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/resolve/c70025be317cb6917c977443cf28b220f76204bd/architecture.png)

## Training

The [SparkTraining repository](https://github.com/RustingStudio/SparkTraining) contains the Rust training source code. The [10M training guide](https://github.com/RustingStudio/SparkTraining/tree/main/models/spark-v1-10m) covers pretraining, chat fine-tuning, answer ranking and checkpoint averaging. The original training datasets are not included.

We trained from scratch on a single RTX 3060 with 12 GB of VRAM. Pretraining covered **2.28 billion token positions** in 556,201 updates with 512-token windows. The first 500M positions were split evenly between Rust code and English from FineWeb-Edu. We then mixed FineWeb-Edu, Cosmopedia v2 and additional Rust code.

For chat training, we removed the auxiliary prediction head and froze the n-gram tables. We trained on assistant replies, ranked plausible answers to science questions and practiced arithmetic, corrections and topic changes. We averaged related checkpoints and gradually extended training sequences to 32,768 tokens. The final pass mixed 20,567 conversations, 6,734 science questions and 14,165 answer comparisons.

## Training compute

We estimate **106.7 PFLOP** for the runs that produced these weights. Pretraining accounts for 104.5 PFLOP. Chat and context training account for another 2.2 PFLOP. We counted shared ancestors once.

We use a [6 × N × D approximation](https://arxiv.org/pdf/2001.08361#page=6), where N counts active transformer weights and D counts training token positions. We count the vocabulary projection once and exclude separate input lookup tables. One PFLOP is 10¹⁵ floating-point operations.

- **SparkV1** used 7.64M active weights during pretraining and 6.84M over 54.4M primary post-training positions. The estimate omits repeated passes through shared blocks, extra prediction and ranking work, and sparse n-gram lookups.
- **[FineWeb 10M Base](https://huggingface.co/PeterRabbit/fineweb-10m-base)** used 10.10M parameters and 200,015,872 training tokens.
- **[LFM2-350M](https://huggingface.co/LiquidAI/LFM2-350M)** used 354.48M parameters and a reported budget of 10T tokens. The estimate approximates its hybrid convolution and attention layers and excludes the teacher’s work during distillation.
- **[Pythia](https://github.com/EleutherAI/pythia)** used 299.89B tokens per model. Removing the untied input embeddings leaves 7.63M, 17.62M and 44.67M weights for the 14M, 31M and 70M models.
- **[SmolLM2 135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M)** and **[135M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct)** share 2T pretraining tokens and 134.52M parameters with tied embeddings.
- **[GPT-2](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)** (42.3%) and **[Qwen2.5 0.5B Instruct](https://qwenlm.github.io/blog/qwen2.5-llm/)** (52.4%) remain in the size comparison. We could not verify their individual training-token totals. WebText's size and Qwen2.5's family maximum of 18T tokens do not establish those totals.

These estimates omit sequence-dependent attention, recomputation, teacher inference, evaluation and discarded experiments. Actual work can be higher, especially for SparkV1's repeated blocks. FLOPs alone cannot establish GPU hours, energy use or price.

## Limitations

**Long-context recall is unreliable.** The longest training stage included only 20 examples above 29,000 tokens. In a small test that moved facts between the beginning, middle and end of documents, Spark gave 5 of 12 exact answers at 8K and 0 of 6 at 32K without search. These probes are too small to estimate general recall rates.

Even in short chats, Spark can confuse names, repeat facts, miss corrections and make basic arithmetic errors.

## License and credits

The weights are available under [Apache 2.0](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/blob/c70025be317cb6917c977443cf28b220f76204bd/LICENSE). We trained SparkV1 with RustingBrain by Vasyl Trefilov. See [dataset notices and credits](https://huggingface.co/rusting-studio/SparkV1-10M-A7M/blob/c70025be317cb6917c977443cf28b220f76204bd/NOTICE.md).
