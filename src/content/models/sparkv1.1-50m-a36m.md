---
name: "SparkV1.1-50M-A36M"
source: https://huggingface.co/rusting-studio/SparkV1.1-50M-A36M
created: 2026-12-23T18:19:42.000Z
pipeline_tag: text-generation
language:
  - en
tags:
  - rust
  - rustingbrain
  - small-language-model
  - mixture-of-recursions
  - mixture-of-experts
  - n-gram-memory
---
How much does increasing Spark from 10M to 50M parameters help on a single RTX 3060? On the same 3,000 multiple-choice questions, **SparkV1.1 Chat answered 1,220 correctly (40.67%)**. [SparkV1 10M](https://huggingface.co/rusting-studio/SparkV1-10M-A7M) answered 1,209 correctly (40.30%). GPT-2 124M answered 1,269 correctly (42.30%).

SparkV1.1 is an experiment in short English conversations. Its chat model has **50.37M transformer parameters** and **33.56M learned n-gram values**. It reuses four blocks to give selected tokens a second pass.

**Training is ongoing.** The results below describe the checkpoint after 30M additional tokens of synthetic training. We’re continuing toward 100M additional tokens.

## Run with RustingStrata

The 50M weights are still in training. There are no GGUF downloads for this checkpoint yet. To try Spark locally today, use the [10M downloads and RustingStrata instructions](https://huggingface.co/rusting-studio/SparkV1-10M-A7M#run-with-rustingstrata).

## Benchmarks

SparkV1.1 answered **11 more questions correctly than SparkV1 10M**. Of the 739 questions where only one model was right, SparkV1.1 got 375 and SparkV1 got 364.

**The entire net gain came from BoolQ.** SparkV1.1 chose “yes” on 499 of 500 questions. It got all 302 “yes” questions right and just one of 198 “no” questions right. The two Spark models tied at 917/2,500 across the other five tasks. This sample gives little evidence of a general improvement.

LFM2-350M scored **40.57%**, three answers behind SparkV1.1. The graph shows the current 50M training checkpoint. An earlier experimental 50M checkpoint scored 41.23% on the same questions.

![Transformer parameters, mean accuracy and estimated pretraining compute. SparkV1 10M (9.21M) 40.3%, 104.5 PFLOP. FineWeb 10M Base (10.10M) 35.5%, 12.1 PFLOP. Pythia 14M (14.07M) 36.4%, 13,700 PFLOP. Pythia 31M (30.49M) 38.1%, 31,700 PFLOP. Pythia 70M (70.43M) 40.1%, 80,400 PFLOP. GPT-2 (124.44M) 42.3%, unknown. SmolLM2 135M (134.52M) 49.3%, 1,610,000 PFLOP. SmolLM2 135M Instruct (134.52M) 44.0%, 1,610,000 PFLOP. LFM2-350M (354.48M) 40.6%, 21,300,000 PFLOP. Qwen2.5 0.5B Instruct (494.03M) 52.4%, unknown. SparkV1.1 50M (50.37M) 40.7%, 143.1 PFLOP.](https://huggingface.co/rusting-studio/SparkV1.1-50M-A36M/resolve/c45762724ae1886771870f09fb326a2540977e4d/accuracy-size.png)

**How to read the chart.** Green highlights higher accuracy with fewer parameters. Circle radius grows logarithmically with estimated pretraining compute. Diamonds mark unknown budgets.

The size axis excludes the separate n-gram tables, which store 33.56M values for SparkV1.1 and 16.79M for SparkV1. Each token reads 128 values. Circle size reflects pretraining alone. Accuracy includes the effects of later training.

**SparkV1.1 by task** · ARC-Easy 32.8%, OpenBookQA 17.6%, PIQA 57.4%, HellaSwag 25.2%, WinoGrande 50.4%, BoolQ 60.6%.

**Method.** We scored 500 questions per task using the same plain zero-shot prompts for every model. Our custom runner chose the answer with the highest summed log probability. Uniform random guessing averages 37.5%. Only OpenBookQA covers its full evaluation split.

**Limits of the comparison.** The chart includes pretrained and instruction-tuned models. The two Spark models differ in architecture, tokenizer, data and training budget. We cannot isolate the effect of model size. Spark saw training examples from the same benchmark families. We filtered for overlap, but prior exposure remains possible. We also inspected these public samples during development. The scores measure answer selection on a familiar sample and tell us little about open-ended chat.

## Architecture

The 50M and A36M labels round the transformer size and active parameter count. SparkV1.1 uses about 36.18M active transformer weights per token, counting each shared block once. Including the n-gram tables, it stores about 83.93M learned values.

- **Mixture of Recursions.** Four of the ten blocks can run twice. A depth router selects tokens for the second pass with a target share of 50%.
- **Mixture of Experts.** Each loop block uses one shared expert and selects two of eight routed experts per active token.
- **Context and memory.** Local attention, global latent attention and Gated DeltaNet process the conversation. Eight hashed tables supply learned patterns from pairs and triples of tokens. The tokenizer has 16,384 entries.

[![SparkV1.1 Chat architecture showing the two-pass loop, routed experts and n-gram memory](https://huggingface.co/rusting-studio/SparkV1.1-50M-A36M/blob/c45762724ae1886771870f09fb326a2540977e4d/architecture.png)](architecture.svg)

## Training

The [SparkTraining repository](https://github.com/RustingStudio/SparkTraining) contains the Rust training source code. The [50M training guide](https://github.com/RustingStudio/SparkTraining/tree/main/models/spark-v1.1-50m) describes the original pilot. That pilot allowed three passes. This checkpoint uses at most two.

We trained from scratch on a single RTX 3060 with 12 GB of VRAM. Pretraining covered **659.26 million token positions** in 160,952 updates. The mix included educational text, nonfiction, stories, math and Rust.

We froze the n-gram tables for chat training and trained on assistant replies, arithmetic, factual questions and conversation follow-ups. We averaged related checkpoints before starting the current continuation.

For this checkpoint we added 5M pilot tokens, 20M tokens of general training and 5M tokens of dialogue and question answering. DeepSeek V4.1 Flash generated the source material. We screened for repetition, malformed conversations, some arithmetic errors and overlap with evaluation material. Factual errors can still pass these checks.

## Training compute

We estimate **153.3 PFLOP** for the runs that produced the checkpoint shown here. Pretraining accounts for 143.1 PFLOP. Subsequent training accounts for 10.2 PFLOP. We counted shared ancestors once.

We use a [6 × N × D approximation](https://arxiv.org/pdf/2001.08361#page=6), where N counts active transformer weights and D counts training token positions. We count the vocabulary projection once and exclude separate input lookup tables. One PFLOP is 10¹⁵ floating-point operations.

- **SparkV1.1** used 36.18M active transformer weights over 659.26M pretraining positions and 47.16M subsequent positions. Repeated passes cost extra compute.
- **[SparkV1 10M](https://huggingface.co/rusting-studio/SparkV1-10M-A7M#training-compute)** used 7.64M active weights over 2.28B pretraining positions, an estimated 104.5 PFLOP.
- **[FineWeb 10M Base](https://huggingface.co/PeterRabbit/fineweb-10m-base)** used 10.10M parameters and 200,015,872 training tokens.
- **[LFM2-350M](https://huggingface.co/LiquidAI/LFM2-350M)** used 354.48M parameters and a reported budget of 10T tokens. The estimate approximates its hybrid convolution and attention layers and excludes the teacher’s work during distillation.
- **[Pythia](https://github.com/EleutherAI/pythia)** used 299.89B tokens per model. Removing the untied input embeddings leaves 7.63M, 17.62M and 44.67M weights for the 14M, 31M and 70M models.
- **[SmolLM2 135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M)** and **[135M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct)** share 2T pretraining tokens and 134.52M parameters with tied embeddings.
- **[GPT-2](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)** (42.3%) and **[Qwen2.5 0.5B Instruct](https://qwenlm.github.io/blog/qwen2.5-llm/)** (52.4%) remain in the size comparison. We could not verify their individual training-token totals. WebText's size and Qwen2.5's family maximum of 18T tokens do not establish those totals.

These estimates omit repeated passes, sparse n-gram lookups, sequence-dependent attention, recomputation, teacher inference, evaluation and discarded experiments. FLOPs alone cannot establish GPU hours, energy use or price.

## Limitations

**Long-context recall is unreliable.** The current training stage uses sequences up to 2,048 tokens. In two checks with a corrected project name, the model failed to recall the new name at both 4K and 8K. Two examples are too few to estimate general recall rates.

Even in short chats, Spark can confuse names, repeat passages in stories and make basic arithmetic errors.

## License and credits

RustingStudio trained SparkV1.1 with RustingBrain by Vasyl Trefilov. A license for the 50M weights has yet to be published.

[Explore the Spark collection](https://huggingface.co/collections/rusting-studio/spark-6b28800501d5d03b9c0bb579)
