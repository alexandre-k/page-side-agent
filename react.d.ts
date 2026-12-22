import type { ForwardRefExoticComponent, ReactNode, RefAttributes } from "react";
import type { PageSideAgentElement, SidePanelOptions } from "./index.js";

export interface PageSideAgentProps extends Omit<SidePanelOptions, "container" | "settingsExtra" | "document" | "onOpen" | "onReady" | "opener"> {
  /** The element's tag, if you registered your own. */
  tag?: string;
  subtitle?: string;
  /** A selector for the button that opens and closes the panel. */
  opener?: string;
  noProvenance?: boolean;
  /** True opens the panel, false closes it. */
  open?: boolean;
  /** Shown in the settings sheet, under the AI choice. */
  settings?: ReactNode;
  onOpen?: (e: Event) => void;
  onClose?: (e: Event) => void;
  onReady?: (engine: any) => void;
}

export const PageSideAgent: ForwardRefExoticComponent<PageSideAgentProps & RefAttributes<PageSideAgentElement>>;
export default PageSideAgent;
