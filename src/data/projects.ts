// Project summaries and measurements from the upstream repositories.
export type ProjectId = 'engine' | 'brain' | 'shader' | 'strata' | 'rpu';
export type Theme = 'copper' | 'verdigris' | 'cobalt' | 'amethyst' | 'phosphor';

export interface Project {
  id: ProjectId; theme: Theme; scene: ProjectId; index: string;
  name: string; stem: string; kicker: string; short: string; lede: string;
  stats: { value: string; unit?: string; label: string }[]; statsFoot: string;
  tags: string[];
  code: { lang: 'rust' | 'bash'; title: string; text: string; hl: number[] };
  repo: string;
}

export const GH = 'https://github.com/RustingStudio/';

export const KAZE = {
  name: 'Kaze-T1-10M-A7M',
  url: 'https://huggingface.co/rusting-studio/Kaze-T1-10M-A7M',
};

export const PROJECTS: Record<ProjectId, Project> = {
  engine: {
    id: 'engine', theme: 'copper', scene: 'engine', index: '01',
    name: 'RustingEngine', stem: 'Engine',
    kicker: 'Game engine / Vulkan / Physics',
    short: 'Build physics-heavy games with Vulkan and a visual editor.',
    lede: 'Simulate thousands of collisions on the GPU while the CPU handles gameplay. Build a scene in the editor, script it in Rust and replay the same scenario to measure your changes.',
    stats: [
      { value: '2,191', unit: 'FPS', label: '10,000 GPU-simulated cubes' },
      { value: '119', unit: 'FPS', label: '50,000 colliding GPU cubes' },
      { value: '65', unit: 'FPS', label: 'Black hole with a 60,000-particle disk' },
    ],
    statsFoot: 'Measured at 1920×1080 on an RTX 3060 and a Ryzen 5 7600X.',
    tags: ['PBR + shadows', 'GPU frustum culling', 'Deterministic scenarios', 'rusting CLI'],
    code: { lang: 'rust', title: 'src/game.rs', text: 'use rusting_engine::prelude::*;\n\nfn update(scene: &mut GameScene<\'_>, time: &FrameTime) {\n    scene.object("Planet").rotate_y(0.2 * time.delta_seconds());\n}\n\nrusting_game!(update);', hl: [4] },
    repo: GH + 'RustingEngine',
  },
  brain: {
    id: 'brain', theme: 'verdigris', scene: 'brain', index: '02',
    name: 'RustingBrain', stem: 'Brain',
    kicker: 'Deep learning / CUDA / Metal',
    short: 'Train neural networks in Rust, from XOR to language models.',
    lede: 'Start with a two-layer network or train a transformer on one desktop GPU. RustingBrain 6.1 lets you mix attention types, reuse decoder blocks and give selected tokens extra computation.',
    stats: [
      { value: '300M', label: 'Parameter LMs on a single GPU' },
      { value: '21,787', label: 'tok/s training at 4 × 1024 (PyTorch: 20,544)' },
      { value: '18', label: 'Tutorial chapters, zero to LMs and images' },
    ],
    statsFoot: '101.7M-parameter transformer, mixed precision, on an RTX 3060 12 GB; PyTorch with torch.compile.',
    tags: ['Flash attention', 'Mixture of Experts', 'LoRA fine-tuning', 'Text to image', 'ONNX import and export'],
    code: { lang: 'rust', title: 'examples/xor.rs', text: 'let mut model = Network::builder()\n    .input_size(2)\n    .dense(8, Activation::Tanh)\n    .dense(1, Activation::Sigmoid)\n    .loss(Loss::BinaryCrossEntropy)\n    .optimizer(Optimizer::adam(0.05))\n    .build();', hl: [3, 4] },
    repo: GH + 'RustingBrain',
  },
  shader: {
    id: 'shader', theme: 'cobalt', scene: 'shader', index: '03',
    name: 'RustingShader', stem: 'Shader',
    kicker: 'Shader pack / GLSL / Iris',
    short: 'Bring soft shadows and volumetric light to Minecraft Java Edition.',
    lede: 'Watch sunlight ripple across the seabed, follow the phases of the moon and see a black hole bend light in the End. Load the GLSL shader pack through Iris.',
    stats: [
      { value: 'PCSS', label: 'Soft shadows, deferred lighting' },
      { value: '3', label: 'Dimensions, each lit its own way' },
      { value: 'GL 3', label: 'Runs through Iris on OpenGL 3.x' },
    ],
    statsFoot: 'Developed on an RTX 3060.',
    tags: ['Volumetric clouds', 'Water caustics', 'Lensed black hole', 'Bloom + auto-exposure'],
    code: { lang: 'bash', title: 'install', text: '# 1. Install Iris for Minecraft Java Edition\n# 2. Download the latest RustingShader release\n$ mv RustingShader.zip ~/.minecraft/shaderpacks/\n# 3. Video Settings → Shader Packs → RustingShader', hl: [3] },
    repo: GH + 'RustingShader',
  },
  strata: {
    id: 'strata', theme: 'amethyst', scene: 'strata', index: '04',
    name: 'RustingStrata', stem: 'Strata',
    kicker: 'LLM inference / CPU / CUDA / Vulkan',
    short: 'Run GGUF models locally, from Kaze-T1 to Qwen4.',
    lede: 'Chat with Kaze-T1 on your CPU or run larger models across the CPU and GPU. When a mixture-of-experts model exceeds GPU memory, Strata runs the remaining experts on the CPU in parallel.',
    stats: [
      { value: '113.4', label: 'tok/s decode after 4K (llama.cpp: 66.5)' },
      { value: '11.7', unit: 'GiB', label: 'Model file size' },
      { value: '2,216', label: 'tok/s prefill at 4K (llama.cpp: ~2,236)' },
    ],
    statsFoot: 'Qwen3.6-35B-A3B UD-Q2_K_XL on an RTX 3060 12 GB + Ryzen 5 7600X, CUDA backend, llama.cpp tuned for the same file.',
    tags: ['Hybrid CPU/GPU MoE', 'CUDA and Vulkan backends', 'MTP speculative decoding', 'OpenAI and Anthropic compatible server', 'Image input'],
    code: { lang: 'bash', title: 'Kaze-T1 · CPU', text: 'M=Kaze-T1-10M-A7M-chat-F32.gguf\nrustingstrata check --model "$M"\nrustingstrata chat --model "$M" --temp 0', hl: [3] },
    repo: GH + 'RustingStrata',
  },
  rpu: {
    id: 'rpu', theme: 'phosphor', scene: 'rpu', index: '05',
    name: 'RustingPU', stem: 'PU',
    kicker: 'AI accelerator / SystemVerilog / Verilator',
    short: 'Simulate an INT8 accelerator in Verilator with a Rust driver.',
    lede: 'Follow a RustingBrain network from training to a simulated chip. The systolic array multiplies INT8 matrices, and the Rust driver checks the output bit for bit against the CPU reference.',
    stats: [
      { value: '97.25%', label: 'MNIST accuracy, equal to host int8' },
      { value: '98.50%', label: 'Array utilization at 8×8' },
      { value: '26.8', unit: 'cycles', label: 'Per MNIST image at 64×64' },
    ],
    statsFoot: '784-128-10 MLP, 10,000 test images, batch 64, in Verilator.',
    tags: ['Output-stationary systolic array', 'On-chip requantization', 'GEMM sequencer', 'Bit-exact with the host'],
    code: { lang: 'rust', title: 'src/main.rs', text: 'use rusting_pu::{quant, Rpu, TILE};\n\nlet mut rpu = Rpu::new()?;\nlet c = rpu.run_tile_i8(&a, &b)?;\nassert_eq!(c, quant::matmul_nt_i8(&a, &b, TILE, TILE, TILE));\nprintln!("{} cycles", rpu.cycles());', hl: [4] },
    repo: GH + 'RustingPU',
  },
};

export const IDS: ProjectId[] = ['engine', 'brain', 'shader', 'strata', 'rpu'];

/** RustingScience: posts on the site, written in their own repository. Not a project, so no theme of its own. */
export const SCIENCE = {
  name: 'RustingScience', stem: 'Science', sub: 'Posts · research notes',
  lede: 'Benchmarks, experiments and research notes on Rust, GPUs and machine learning. Every number comes with the script and the hardware that produced it.',
  repo: GH + 'RustingScience',
};

/** Prefix a site path with the configured base ("/engine/docs/" → "/RustingStudioWebSite/engine/docs/"). */
export const u = (p: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + p.replace(/^\//, '');
