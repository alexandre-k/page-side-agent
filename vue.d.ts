import type { DefineComponent } from "vue";
import type { SidePanelOptions } from "./index.js";

export interface PageSideAgentProps extends Omit<SidePanelOptions, "container" | "settingsExtra" | "document" | "onOpen" | "onReady" | "opener"> {
  tag?: string;
  subtitle?: string;
  opener?: string;
  noProvenance?: boolean;
  open?: boolean;
}

/** Emits open, close and ready (the engine). The default slot goes into the settings sheet. */
export const PageSideAgent: DefineComponent<PageSideAgentProps>;
export default PageSideAgent;
