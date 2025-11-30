// TypeScript declarations for PyScript window extensions

declare global {
  interface Window {
    pyscriptStart?: () => boolean;
    pyscriptStop?: () => boolean;
    getPyScriptStatus?: () => {
      stop_flag: boolean;
      has_client_script: boolean;
      timestamp: number;
    };
    setPyScriptFlag?: (name: string, value: any) => boolean;
    stop_flag?: boolean;
    get_python_status?: () => any;
    set_stop_flag?: (value: boolean) => boolean;
  }
}

export {};

