// TypeScript declarations for PyScript window extensions

export interface PyScriptStatus {
  stop_flag: boolean;
  has_client_script: boolean;
  timestamp: number;
  isReady?: boolean;
  isRunning?: boolean;
}

declare global {
  interface Window {
    hooks?: any;
    pyscriptStart?: () => boolean;
    pyscriptStop?: () => boolean;
    getPyScriptStatus?: () => PyScriptStatus;
    setPyScriptFlag?: (name: string, value: boolean) => boolean;
    stop_flag?: boolean;
    get_python_status?: () => any;
    set_stop_flag?: (value: boolean) => boolean;
  }
}

export {};

