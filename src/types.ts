// Every key the server reads ends in "_": the server renames those per install
// (see randomize.go), and the trailing underscore is what it matches.

export interface Brand {
  brand_: string;
  version_: string;
}

export interface WorkerView {
  ua_: string;
  langs_: string[];
  hwc_: number;
  wd_: boolean;
  pl_: string;
  dm_: number;
  tz_: string;
  glh_: string;
  gl_: string;
}

export interface IframeView {
  ua_: string;
  wd_: boolean;
  plat_: string;
  tz_?: string;
}

export interface Fonts {
  segoe_: boolean;
  consolas_: boolean;
  dejavu_: boolean;
  liberation_: boolean;
  hneue_: boolean;
  menlo_: boolean;
}

export interface PluginInfo {
  real_: boolean;
  names_: string[];
  mimes_: number;
}

export interface HighEntropy {
  pv_: string;
  arch_: string;
  bits_: string;
  fvl_: Brand[];
}

export interface Signals {
  ua_: string;
  uad_: boolean;
  brands_: Brand[];
  mob_: boolean;
  plat_: string;
  wd_: boolean;
  langs_: string[];
  plugins_: number;
  hwc_: number;
  tz_: string;
  outer_: [number, number];
  scr_: [number, number];
  glr_: string;
  glh_: string;
  chr_: boolean;
  cdp_: boolean;
  evl_: number;
  ntf_: boolean;
  glb_: boolean;
  wdt_: boolean;
  pl_: string;
  ifr_: IframeView | null;
  eng_: string;
  uadn_: boolean;
  ftr_: boolean;
  vis_: string;
  cnv_: boolean;
  det_: boolean;
  dm_: number;
  glx_: boolean;
  mtp_: number;
  sbw_: number;
  arch_: string;
  hov_: number;
  fonts_: Fonts | null;
  tmd_: number;
  bid_: string;
  osc_: string;
  h264_: string;
  tamp_: string[];
  papi_: { desk_: boolean; andr_: boolean };
  plg_: PluginInfo | null;
  tick_: number;
  loc_: string;
  proc_: boolean;
  brave_: boolean;
  tzo_: [number, number];
  wdtype_: string;
  perms_?: number;
  gpufb_?: boolean;
  he_?: HighEntropy | null;
  w_?: WorkerView;
  aerr_?: boolean;
  inp_?: boolean;
  act_?: boolean;
}

export interface Submission {
  t_: string;
  c_: string;
  s_: Signals;
  p_: string;
}

// Navigator fields that lib.dom does not declare.
export type Nav = Navigator & {
  deviceMemory?: number;
  userAgentData?: {
    brands?: { brand: string; version: string }[];
    mobile?: boolean;
    platform?: string;
    getHighEntropyValues?: (hints: string[]) => Promise<{
      platformVersion?: string;
      architecture?: string;
      bitness?: string;
      fullVersionList?: { brand: string; version: string }[];
    }>;
  };
  hid?: unknown;
  brave?: unknown;
  buildID?: unknown;
  oscpu?: unknown;
};
