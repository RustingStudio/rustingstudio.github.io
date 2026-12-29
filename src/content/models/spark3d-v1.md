---
name: "Spark3D-v1"
source: https://huggingface.co/rusting-studio/Spark3D-v1
created: 2026-12-27T11:53:48.000Z
license: apache-2.0
pipeline_tag: image-to-3d
base_model: VAST-AI/TripoSG
tags:
  - image-to-3d
  - texture-completion
  - mesh
  - glb
  - rust
  - pytorch
  - rustingbrain
  - dinov2
  - google-scanned-objects
---
**One image in, one textured GLB out.** Spark3D reconstructed the toy below in **31.8 seconds** on a single RTX 3060 after loading the models. The file contains 488,336 triangles, UV coordinates and a 2048 × 2048 base color texture. Download it and turn it around.

![The source image stays still while the same fire engine rotates with and without its texture. Shape generation took 29.2 seconds and texture completion took 2.6 seconds.](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/1ab21e8d563be8cbed6f02d4184ecff788fd3fb5/./media/turntable.gif)

[Open the GLB](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/samples/fire-engine.glb) · [Run locally](#run-locally) · [16-object gallery](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/media/gallery.pdf) · [Benchmark](#how-much-does-the-network-help) · [Architecture](#architecture) · [Checksums](https://huggingface.co/rusting-studio/Spark3D-v1/blob/main/SHA256SUMS)

We built Spark3D around a practical question. If the photo shows only three wheels, how should the model color the other three? The visible wheels give it a useful clue. The lettering on the truck is a harder case. Copying it to the opposite side can put it in the wrong place.

**Where the weights come from.** [VAST-AI’s TripoSG](https://huggingface.co/VAST-AI/TripoSG) generates the shape. We keep its weights frozen. RustingStudio trained a **14,068-parameter surface color network** and built the camera fitting, adaptive decoding, symmetry matching and Rust texture baker around it. The [56.9 kB Safetensors file](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/model.safetensors) holds that network. Setup downloads the **7.95 GB** shape weights separately.

## Run locally

Use Linux with a CUDA-enabled PyTorch installation, Python, Rust 1.88 or newer, Cargo, curl, tar and the Hugging Face CLI. Start in an environment where PyTorch can see your GPU. The release includes the runner and Rust helper sources.

```bash
hf download rusting-studio/Spark3D-v1 --local-dir Spark3D-v1
cd Spark3D-v1
sha256sum -c SHA256SUMS
python -m pip install -r requirements.txt
bash setup.sh
python spark3d.py --image samples/fire-engine.jpg --out my-truck.glb
```

Setup builds two native helpers, fetches pinned upstream source archives and checks each downloaded model component. Subsequent inference runs offline. The tested machine used a 12 GB RTX 3060, Python 3.14 and CUDA PyTorch 2.12.1. The Hub repository provides a local runner.

### Use your own image

Choose one upright object fully in frame. A three-quarter view on white or transparency works best. Leave room around thin parts such as wheels, straps and handles. Use transparency for white objects.

```bash
python spark3d.py --image object.png --out object.glb
```

| Goal | Option | Trade-off |
|---|---|---|
| Preview a shape quickly | `--resolution 128 --steps 15` | Fine structures can disappear |
| Keep more surface detail | `--resolution 256 --steps 30` | Default settings used for the truck |
| Reduce mesh size | `--faces 80000` | Simplification can soften printed details |
| Change texture resolution | `--texture-size 1024`, `2048` or `4096` | The input and mesh limit effective detail |
| Try a different reconstruction | `--seed 17` | The default seed is 42 |

<details>
<summary>Generate the shape once, then texture it separately</summary>

```bash
python spark3d.py --image object.png --shape-only --out shape.glb
python spark3d.py --image object.png --mesh shape.glb --out painted.glb
```

The second command skips the shape model. A machine used only to paint existing Spark3D shapes can run `bash setup.sh --paint-only` and use CPU PyTorch. The mesh reader expects the centered, upright, single-object GLB written by Spark3D. Use separate input and output paths. Existing scene hierarchies, rigs and materials are outside the export format.

</details>

## What happens behind the object?

![Sneaker, dinosaur, backpack and cleat. Each row shows the source, untextured mesh, textured input view and textured rear view.](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/1ab21e8d563be8cbed6f02d4184ecff788fd3fb5/./media/cases.png)

Look at the blue shoe’s sole, then the back of the yellow cleat. The sole stays white around the heel. The stripes lose definition on the far side. On the backpack the pattern continues onto surfaces where a real bag might have straps.

[Inspect the cleat GLB](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/samples/cleat.glb) · [Download all 16 comparisons](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/media/gallery.pdf)

The gallery uses single renders of Google Scanned Objects with a known camera, reproduced with `--view 0`. The rotating truck at the top uses automatic camera estimation, the default for your own images. Both modes use one input view. The camera fit can change which side faces the viewer. The original and textured versions of each gallery mesh have identical triangle coordinates.

## How much does the network help?

On **64 held-out scans**, the network reduced hidden-point RGB error by **30.1%** relative to transferring the nearest visible color. It improved 61 objects and scored worse on three. This experiment isolates the texture network on sampled surfaces. It does not measure end-to-end reconstruction accuracy on photographs.

![Per-object reduction in mean absolute color error for 64 held-out scans. The nearest point baseline scored 0.1218 and Spark3D scored 0.0851.](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/1ab21e8d563be8cbed6f02d4184ecff788fd3fb5/./media/scores.png)

[Scores for each object](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/eval/objects.csv) · [Evaluation code](https://huggingface.co/rusting-studio/Spark3D-v1/blob/main/tools/shape/check_paint.py) · [Development curve](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/eval/development.jsonl)

<details>
<summary>How we separated training, checkpoint selection and evaluation</summary>

We trained on 903 objects and selected the checkpoint on a separate 64-object development set. The 64 evaluation objects were held out from both. These splits describe RustingStudio’s texture training. We cannot establish which objects the upstream shape model saw.

We start with 8,192 surface samples per scan. A sparse depth buffer and surface orientation determine visibility for one camera per object. We perturb the observed brightness and add color noise. Each method receives the same observations. The baseline uses the nearest point in position and scaled normal coordinates. The network also considers reflected candidates.

We sampled 1,024 query points per scan and scored the 45,234 hidden queries. The metric averages absolute differences across all hidden points and RGB channels on a 0–1 scale. Camera estimation, dense symmetry transfer, smoothing and UV baking are outside this test.

The largest regression was FARM_ANIMAL, where mean absolute error rose by 0.0134. The other regressions were Racoon and the white gaming mouse.

</details>

<details>
<summary>Shape measurements and export checks</summary>

The [16 gallery objects](https://huggingface.co/rusting-studio/Spark3D-v1/resolve/main/eval/geometry.tsv) include four deliberately difficult examples. We sampled 50,000 points on each surface in each direction and measured distance to the opposite mesh. The F-score combines the two fractions within a distance threshold. The normalized reference fits a box with longest side two. The comparison uses the original calibrated alignment before the texture camera correction.

| Distance threshold | Mean surface F-score |
|---:|---:|
| 0.005 | 0.1407 |
| 0.010 | 0.2665 |
| 0.020 | 0.4650 |

At 0.020 the coffee tin scored 0.9002 and the dinosaur scored 0.0882. A plausible silhouette from a new viewing angle can hide large geometric or orientation errors. This small selection has a different evaluation protocol from the earlier Spark3D releases.

We reopened all 16 GLBs, decoded their embedded PNGs and compared every triangle with the source mesh. All coordinates matched. The baker reported zero overlapping interior samples across these 16 atlases.

</details>

## Architecture

| Stage | What happens | Output |
|---|---|---|
| Image conditioning | Crop and pad the subject. TripoSG’s DINOv2 encoder reads the image. | Image features |
| Shape sampling | Run 30 rectified-flow updates in half precision with guidance 7.0. | 2,048 shape tokens of width 64 |
| Surface extraction | Query a coarse 64³ grid, refine near sign changes and extract triangles with marching cubes. | Centered mesh |
| Visibility | Fit an orthographic camera and compare the projected vertices with a depth buffer. | Observed colors and confidence |
| Hidden color | Fit a mirror plane. Score eight candidate observations per vertex with a shared MLP, pooled context and a bounded RGB correction. | Predicted vertex colors |
| Export | Preserve high-confidence samples, transfer detail where geometry agrees and smooth inferred colors along mesh edges. Pack UV islands and bake a PNG. | One glTF 2.0 binary |

The network sees position, normal, color, distance and reflection information. It learns which visible materials to reuse. Direct observations keep fine markings sharp. UV seams can add vertices while preserving the original triangles.

### Compute on one RTX 3060

| Measurement | Result | Scope |
|---|---:|---|
| Shape generation | 29.2 s | Fire engine, full mesh |
| Texture completion and export | 2.6 s | Same object, 2048² atlas |
| Repeated texturing | 2.1 s per object | Mean over 16 existing meshes |
| Peak PyTorch reservation | 5,278 MiB | Full sample run, excludes other GPU allocations |
| Texture network training | 3,500 updates | Best development checkpoint at step 3,400 |
| Training peak PyTorch reservation | 734 MiB | Texture network and cached training features |

Timings exclude setup and model loading. On a second run with the packaged runner the shape took 28.3 seconds and texturing took 3.0 seconds. Both files had the same SHA-256 digest on the test machine. Different environments may produce different results.

## Limits and intended use

Spark3D works best for previews, asset prototyping and visual inspection. Check silhouettes, scale, topology and the underside before using a mesh in production. Thin parts may merge. The model can mirror text, repeat lights on the rear, miss straps and bake shadows into the base color. It provides no measured scale, rig, normal map or learned roughness map. The examples use rendered scan views. Performance on cluttered photographs remains unmeasured.

## Credits and release history

- **RustingStudio** trained the [color network](https://huggingface.co/rusting-studio/Spark3D-v1/blob/main/tools/shape/paint_model.py) and developed the inference and export pipeline. [Training notes](https://huggingface.co/rusting-studio/Spark3D-v1/blob/main/TRAINING.md) · [Apache-2.0 texture weights](https://huggingface.co/rusting-studio/Spark3D-v1/blob/main/LICENSE) · [Code license](https://huggingface.co/rusting-studio/Spark3D-v1/blob/main/LICENSE-CODE.md)
- **VAST-AI-Research** provides the frozen [TripoSG model](https://huggingface.co/VAST-AI/TripoSG) and [upstream code](https://github.com/VAST-AI-Research/TripoSG). Setup downloads these separately under their own terms.
- **Google Research** provides [Google Scanned Objects](https://goo.gle/scanned-objects), Downs et al., ICRA 2022, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The example images are rendered views. The meshes and comparisons are generated adaptations. [Attribution and notices](https://huggingface.co/rusting-studio/Spark3D-v1/blob/main/NOTICE)
- Uses [RustingBrain](https://github.com/RustingStudio/RustingBrain) by Vasyl Trefilov.

[All Spark3D releases](https://huggingface.co/collections/rusting-studio/spark3d-6b0706c3ad8bec7c48275a14) · [Spark3D v0.2](https://huggingface.co/rusting-studio/Spark3D-v0.2) · [Spark3D v0.1](https://huggingface.co/rusting-studio/Spark3D-v0.1)
