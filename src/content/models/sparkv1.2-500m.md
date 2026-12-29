---
name: "SparkV1.2-500M"
source: https://huggingface.co/rusting-studio/SparkV1.2-500M
created: 2026-12-28T22:47:55.000Z
pipeline_tag: text-generation
language:
- en
- de
tags:
- rustingbrain
- bilingual
- small-language-model
- mixture-of-recursions
- n-gram-memory
- rust
- pretraining
---
![RustingStudio · SparkV1.2 · 500M · English and German](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/336600f94481c7cbd5fbc84c83272aa99c38618d/./spark.png)

**SparkV1.2 is a bilingual language model in pretraining at RustingStudio in Germany.** We are training it from scratch on one NVIDIA RTX 3060. Our goal is to answer the same question reliably in English and German on local hardware.

**No weights are available yet.** The training curve is Spark’s. The benchmark scores below belong to five reference models.

<details>
<summary>Auf Deutsch · Modell und erste Ergebnisse</summary>

Wir trainieren SparkV1.2 auf einer einzelnen RTX 3060. Der Kern hat 496,79 Millionen Parameter. Weitere 300 Millionen gelernte Werte speichern Informationen über kurze Tokenfolgen. Für das gesamte Training streben wir einen Anteil von jeweils 45 % deutschen und englischen Texten sowie 10 % Rust-Code an.

Wie gut versteht ein kleines Modell dieselbe Frage in beiden Sprachen? Im ersten Vergleich mit 299 Fragepaaren reagierten einige Modelle stark auf die Reihenfolge der Antworten. Bei Qwen2.5 0.5B Instruct wechselte der Abstand im XNLI-Test mit Chat-Vorlage von 28 Prozentpunkten zugunsten des Englischen zu zwei Punkten zugunsten des Deutschen. Deshalb zeigen wir beide Reihenfolgen.

Die Gewichte von SparkV1.2 sind noch nicht verfügbar. Die Lernkurve zeigt unseren Trainingslauf. Die übrigen Modelle liefern die Vergleichswerte für die spätere Auswertung.

</details>

[Training](#training) · [Benchmarks](#benchmarks) · [Tokenization](#tokenization) · [Architecture](#architecture) · [Results and predictions](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/main/benchmarks.json)

## Training

Spark has **496.79M core parameters** and a separate memory with **300.00M learned values** for short token sequences. We train it to predict the next token using [RustingBrain](https://github.com/RustingStudio/RustingBrain), mixed precision and AdamW with 8-bit optimizer state.

![Training loss over the first 3,000 updates. Validation loss decreased on all six datasets between updates 1,000 and 3,000.](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/336600f94481c7cbd5fbc84c83272aa99c38618d/./training.png)

The curve averages consecutive groups of 25 updates. Each update covers 16,384 token positions. At each validation point we use the same 32 sequences per source, taking the first 2,048 tokens of each. Compare each row over time. Tokenization and text difficulty differ across sources, so lower German loss alone cannot establish stronger German comprehension.

**Data mix.** The initial 4B-token corpus contains 79.48% English, 10.00% German and 10.52% Rust. Sources include educational web pages, encyclopedia articles, books and Rust repositories. We are collecting additional material to target **45% English, 45% German and 10% Rust** across 7.07B token positions. These are planned proportions across the entire run.

## Benchmarks

We ask each model the same question in English and German. [Global-MMLU](https://huggingface.co/datasets/CohereLabs/Global-MMLU) tests subject knowledge, [XNLI](https://aclanthology.org/D18-1269/) tests whether a statement follows from a premise, and [PAWS-X](https://aclanthology.org/D19-1382/) tests whether two sentences have the same meaning.

### Five reference models

![English and German accuracy for five reference models on Global-MMLU, XNLI and PAWS-X. Each pair of bars uses the same questions in both languages. Exact values follow.](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/336600f94481c7cbd5fbc84c83272aa99c38618d/./benchmarks.png)

Each model saw **299 comparable pairs** in this development pilot. We used the same zero-shot prompts for all five models, including the base and instruction-tuned variants. We score a single answer letter without generating an explanation.

<details>
<summary>Exact scores, paired differences and 95% intervals</summary>

| Model | Task | Pairs | English | German | Gap (pp) | 95% interval (pp) |
|---|---|---:|---:|---:|---:|---:|
| Qwen2.5-0.5B-Instruct | Global-MMLU | 100 | 50.0% | 31.0% | -19.0 | -30.0 to -8.0 |
| Qwen2.5-0.5B-Instruct | XNLI | 100 | 67.0% | 39.0% | -28.0 | -38.6 to -17.4 |
| Qwen2.5-0.5B-Instruct | PAWS-X | 99 | 70.7% | 47.5% | -23.2 | -38.1 to -8.4 |
| Qwen2.5-0.5B | Global-MMLU | 100 | 46.0% | 29.0% | -17.0 | -29.2 to -4.8 |
| Qwen2.5-0.5B | XNLI | 100 | 68.0% | 37.0% | -31.0 | -43.6 to -18.4 |
| Qwen2.5-0.5B | PAWS-X | 99 | 53.5% | 60.6% | +7.1 | -7.3 to +21.5 |
| Qwen3-0.6B | Global-MMLU | 100 | 46.0% | 44.0% | -2.0 | -14.5 to +10.5 |
| Qwen3-0.6B | XNLI | 100 | 36.0% | 37.0% | +1.0 | -8.8 to +10.8 |
| Qwen3-0.6B | PAWS-X | 99 | 48.5% | 47.5% | -1.0 | -3.0 to +1.0 |
| LFM2-350M | Global-MMLU | 100 | 26.0% | 18.0% | -8.0 | -18.3 to +2.3 |
| LFM2-350M | XNLI | 100 | 41.0% | 39.0% | -2.0 | -10.3 to +6.3 |
| LFM2-350M | PAWS-X | 99 | 56.6% | 42.4% | -14.1 | -27.0 to -1.2 |
| SmolLM2-360M-Instruct | Global-MMLU | 100 | 28.0% | 28.0% | 0.0 | -12.8 to +12.8 |
| SmolLM2-360M-Instruct | XNLI | 100 | 32.0% | 33.0% | +1.0 | -2.4 to +4.4 |
| SmolLM2-360M-Instruct | PAWS-X | 99 | 52.5% | 45.5% | -7.1 | -26.4 to +12.3 |

The gap is German accuracy minus English accuracy in percentage points, calculated before rounding. A negative value means lower accuracy in German. The approximate intervals account for shared premises in XNLI and otherwise use paired questions. They describe sampling uncertainty under this protocol. They do not account for prompt choice or multiple comparisons.

**Model revisions**\
[Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775) · [Qwen2.5-0.5B](https://huggingface.co/Qwen/Qwen2.5-0.5B/tree/060db6499f32faf8b98477b0a26969ef7d8b9987) · [Qwen3-0.6B](https://huggingface.co/Qwen/Qwen3-0.6B/tree/c1899de289a04d12100db370d81485cdf75e47ca) · [LFM2-350M](https://huggingface.co/LiquidAI/LFM2-350M/tree/f37d3f5c8c5484bc01dad379a595cf4c68c4e70e) · [SmolLM2-360M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/tree/a10cc1512eabd3dde888204e902eca88bddb4951)

</details>

### A closer look at Qwen2.5 0.5B Instruct

All three development sets are complete for this checkpoint. The 4,726 comparable pairs include the pilot. We kept the original answer order here.

| Task | Pairs | English | German | Gap (pp) | 95% interval (pp) |
|---|---:|---:|---:|---:|---:|
| Global-MMLU | 278 | 47.1% | 30.9% | -16.2 | -22.9 to -9.5 |
| XNLI | 2,490 | 69.6% | 37.7% | -31.9 | -33.6 to -30.2 |
| PAWS-X | 1,958 | 66.1% | 42.3% | -23.9 | -27.4 to -20.3 |

On German PAWS-X, Qwen chose **B (Ja) on 1,957 of 1,958 questions**. Always choosing the same letter on this task largely measures how often that label is correct. We also tested what happened when we moved the choices.

### When the answers move

![Qwen2.5 Instruct language gaps before and after a one-position rotation. With its chat prompt, XNLI moves from 28 points lower in German to 2 points higher.](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/336600f94481c7cbd5fbc84c83272aa99c38618d/./order.png)

In the 299-pair pilot, we moved the first option to the end and mapped predictions back to the original answers. With Qwen's chat template, the XNLI gap went from **−28 to +2 points**. On just **21 of 100** German items, Qwen chose the same answer after the letters changed. That sensitivity makes a single estimate of Qwen's German ability unreliable.

<details>
<summary>Rotated scores and answer consistency for all five models</summary>

Agreement is the share of questions where a model chose the same answer after the letters changed. The accuracy columns here use the rotated order only.

| Model | Task | EN accuracy | DE accuracy | EN agreement | DE agreement |
|---|---|---:|---:|---:|---:|
| Qwen2.5-0.5B-Instruct | Global-MMLU | 48.0% | 36.0% | 63.0% | 20.0% |
| Qwen2.5-0.5B-Instruct | XNLI | 50.0% | 34.0% | 74.0% | 4.0% |
| Qwen2.5-0.5B-Instruct | PAWS-X | 56.6% | 47.5% | 57.6% | 77.8% |
| Qwen2.5-0.5B | Global-MMLU | 47.0% | 31.0% | 59.0% | 7.0% |
| Qwen2.5-0.5B | XNLI | 53.0% | 32.0% | 70.0% | 62.0% |
| Qwen2.5-0.5B | PAWS-X | 52.5% | 51.5% | 62.6% | 44.4% |
| Qwen3-0.6B | Global-MMLU | 46.0% | 34.0% | 41.0% | 43.0% |
| Qwen3-0.6B | XNLI | 33.0% | 31.0% | 72.0% | 6.0% |
| Qwen3-0.6B | PAWS-X | 47.5% | 44.4% | 97.0% | 72.7% |
| LFM2-350M | Global-MMLU | 32.0% | 35.0% | 15.0% | 10.0% |
| LFM2-350M | XNLI | 38.0% | 36.0% | 28.0% | 6.0% |
| LFM2-350M | PAWS-X | 49.5% | 58.6% | 26.3% | 25.3% |
| SmolLM2-360M-Instruct | Global-MMLU | 25.0% | 25.0% | 10.0% | 5.0% |
| SmolLM2-360M-Instruct | XNLI | 34.0% | 37.0% | 0.0% | 0.0% |
| SmolLM2-360M-Instruct | PAWS-X | 47.5% | 54.5% | 0.0% | 12.1% |
| Qwen2.5-0.5B-Instruct (chat) | Global-MMLU | 49.0% | 30.0% | 36.0% | 23.0% |
| Qwen2.5-0.5B-Instruct (chat) | XNLI | 38.0% | 40.0% | 56.0% | 21.0% |
| Qwen2.5-0.5B-Instruct (chat) | PAWS-X | 37.4% | 47.5% | 82.8% | 94.9% |

</details>

<details>
<summary>Sampling, prompts and scoring</summary>

- **Development pool.** We started with Global-MMLU development and XNLI and PAWS-X validation. We removed 5 Global-MMLU and 18 PAWS-X pairs whose normalized input overlapped a reserved evaluation item. The remaining 4,752 pairs include 4,726 with matching keys, nonempty fields and distinct options.
- **Pilot.** We sorted pair IDs by a fixed SHA-256 hash within each task and took the first 100 pairs. One PAWS-X pair had different answer keys across languages. Both versions stayed in the raw results and we excluded the pair from language comparisons. The second answer order reuses the same items. The download lists every source ID and exclusion.
- **Raw prompts.** Each prompt ends in `Answer:` or `Antwort:`. We pick the valid space-prefixed letter with the highest next-token score. Ties go to the first presented option. We use no examples, chat wrapper, tools or reasoning tokens.
- **Chat check.** We separately tested Qwen2.5 Instruct's native template and default system message. We requested a single answer letter in the corresponding language and scored bare letters. The instruction, template and label spacing changed together.
- **Inference.** We used CPU inference with BF16 weights and states, projecting the final hidden state onto candidate letters in FP32. We checked token boundaries and used complete prompts.
- **Overlap.** Training overlap for the reference models is unknown. The additional overlap-filtered results in the download refer only to matches against Spark's initial 4B-token corpus. Short matches and paraphrases can escape that check.

[Download the measurements](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/main/benchmarks.json) for the source revisions, item IDs, prompt templates, predictions, option frequencies, intervals and training curve. The results are local measurements and may differ from published leaderboard scores.

</details>

## Tokenization

A balanced token budget can still cover different amounts of text in each language. We tokenized all 4,726 matched prompt pairs, including instructions and choices, with both tokenizers.

![For every 100 English tokens, Spark uses 188, 170 and 152 German tokens on the three tasks. Qwen uses 144, 144 and 123.](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/336600f94481c7cbd5fbc84c83272aa99c38618d/./tokens.png)

For example, the German XNLI prompts took **70% more tokens** than their English counterparts with Spark's tokenizer and **44% more** with Qwen's. These ratios reflect both the translations and the tokenizers. They apply to the benchmark prompts.

## Architecture

Spark uses 24 blocks. Ten use Gated DeltaNet, eight use grouped-query attention over the last 2,048 tokens and six use multi-head latent attention over the full preceding sequence.

The depth router selects tokens for a second pass through blocks 10–13, reusing the same weights. The training target is a 50% repeat rate. The n-gram memory retrieves learned representations of token pairs and triples before blocks 2 and 10.

![SparkV1.2 architecture, read from bottom to top. The four central blocks share weights across passes. Memory enters at two points.](https://huggingface.co/rusting-studio/SparkV1.2-500M/resolve/336600f94481c7cbd5fbc84c83272aa99c38618d/./architecture.png)

**What counts toward 500M?** The core contains 496,790,600 parameters. The lookup tables add 300,004,992 learned values, bringing the combined count to **796,795,592**. The tables consume storage even though each token reads only a small subset.

**Context length.** Training uses windows of 2,048, 4,096 and 8,192 tokens. The configuration allows 65,536 positions. Reliable recall at long distances remains unverified.

## Release evaluation

We reserved a separate set of 22,202 English–German question pairs across the three tasks above, [Belebele](https://huggingface.co/datasets/facebook/belebele) for reading comprehension and [MGSM](https://huggingface.co/datasets/juletxara/mgsm) for arithmetic. We will report [GermanQuAD](https://huggingface.co/datasets/deepset/germanquad) and [SQuAD](https://rajpurkar.github.io/SQuAD-explorer/) separately because they contain different questions.

These development results leave conversation quality, Rust code correctness and long-context recall open. Each needs its own evaluation.

[RustingStudio](https://huggingface.co/rusting-studio) · [Spark collection](https://huggingface.co/collections/rusting-studio/spark-6b28800501d5d03b9c0bb579)
