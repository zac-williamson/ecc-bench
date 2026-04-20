import type { MsmLib } from './types';
import { barretenbergLib } from './libs/barretenberg';
import { arkworksLib } from './libs/arkworks';
import { mitschabaudeLib } from './libs/mitschabaude';
import { gnarkLib } from './libs/gnark';
import { constantineLib } from './libs/constantine';
import { icmeWebgpuLib } from './libs/icme-webgpu';
import { penumbraWebgpuLib } from './libs/penumbra-webgpu';
import { zkmoproMetalLib } from './libs/zkmopro-metal';

export const libs: MsmLib[] = [
  barretenbergLib,
  arkworksLib,
  mitschabaudeLib,
  gnarkLib,
  constantineLib,
  icmeWebgpuLib,
  penumbraWebgpuLib,
  zkmoproMetalLib,
];
