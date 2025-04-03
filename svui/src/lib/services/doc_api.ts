/**
 * API Documentation Service
 * Parses Python API documentation and formats it for use in the server_state component
 */

import ARCApi from '$lib/api/arc';

export interface ApiCall {
  name: string;
  endpoint: string;
  method: 'GET' | 'POST';
  description: string;
  category: string;
  subcategory?: string;
  payload: Record<string, any>;
  expectedResponse: Record<string, any>;
}

/**
 * Returns a list of API calls from the Python API documentation
 */
export function getApiCallsDefault(): ApiCall[] {
  return [
    // Network and Initialization - Network Control
    {
      name: 'Initialize Network',
      endpoint: '/init_network',
      method: 'POST',
      description: 'Initiates slave network',
      category: 'Network and Initialization',
      subcategory: 'Network Control',
      payload: {},
      expectedResponse: {
        success: true,
        message: 'Network initialized successfully'
      }
    },
    
    // Network and Initialization - Axis Initialization
    {
      name: 'Initialize Axes',
      endpoint: '/init_axes',
      method: 'POST',
      description: 'Initiates axes initialization',
      category: 'Network and Initialization',
      subcategory: 'Axis Initialization',
      payload: {},
      expectedResponse: {
        success: true,
        message: 'Axes initialized successfully'
      }
    },
    
    // Network and Initialization - Operation Mode Control
    {
      name: 'Request Pre-operational Mode',
      endpoint: '/req_preop',
      method: 'POST',
      description: 'Initiates pre-operational mode request',
      category: 'Network and Initialization',
      subcategory: 'Operation Mode Control',
      payload: {},
      expectedResponse: {
        success: true,
        message: 'Pre-operational mode requested successfully'
      }
    },
    {
      name: 'Request Operational Mode',
      endpoint: '/req_op',
      method: 'POST',
      description: 'Initiates operational mode request',
      category: 'Network and Initialization',
      subcategory: 'Operation Mode Control',
      payload: {},
      expectedResponse: {
        success: true,
        message: 'Operational mode requested successfully'
      }
    },
    
    // Slave Management
    {
      name: 'Get Number of Slaves',
      endpoint: '/get_number_of_slaves',
      method: 'GET',
      description: 'Initiates slave count request',
      category: 'Slave Management',
      payload: {},
      expectedResponse: {
        count: 4,
        success: true
      }
    },
    
    // Motion Control - Axis Control
    {
      name: 'Axis Servo On',
      endpoint: '/axis_servo_on',
      method: 'POST',
      description: 'Initiates servo on command',
      category: 'Motion Control',
      subcategory: 'Axis Control',
      payload: {
        axs_idx: 0 // Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Servo turned on successfully'
      }
    },
    {
      name: 'Axis Servo Off',
      endpoint: '/axis_servo_off',
      method: 'POST',
      description: 'Initiates servo off command',
      category: 'Motion Control',
      subcategory: 'Axis Control',
      payload: {
        axs_idx: 0 // Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Servo turned off successfully'
      }
    },
    {
      name: 'Axis Move Position',
      endpoint: '/axis_move_pos_def',
      method: 'POST',
      description: 'Initiates position movement',
      category: 'Motion Control',
      subcategory: 'Axis Control',
      payload: {
        axs_idx: 0, // Unsigned Integer
        end_pos: 10.5, // 64-bit floating point
        prcn: 1 // 8-bit Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Position movement initiated'
      }
    },
    {
      name: 'Axis Move Velocity',
      endpoint: '/axis_move_vel_def',
      method: 'POST',
      description: 'Initiates velocity movement',
      category: 'Motion Control',
      subcategory: 'Axis Control',
      payload: {
        axs_idx: 0, // Unsigned Integer
        end_vel: 5.0, // 64-bit floating point
        prcn: 1 // 8-bit Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Velocity movement initiated'
      }
    },
    {
      name: 'Wait for Axis Motion Completion',
      endpoint: '/axis_wait_motion_done',
      method: 'POST',
      description: 'Initiates wait for axis motion completion',
      category: 'Motion Control',
      subcategory: 'Axis Control',
      payload: {
        axs_idx: 0 // Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Motion completed'
      }
    },
    
    // Motion Control - Group Control
    {
      name: 'Group Servo On',
      endpoint: '/group_servo_on',
      method: 'POST',
      description: 'Initiates group servo on',
      category: 'Motion Control',
      subcategory: 'Group Control',
      payload: {
        grp_idx: 0 // Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Group servo turned on successfully'
      }
    },
    {
      name: 'Group Servo Off',
      endpoint: '/group_servo_off',
      method: 'POST',
      description: 'Initiates group servo off',
      category: 'Motion Control',
      subcategory: 'Group Control',
      payload: {
        grp_idx: 0 // Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Group servo turned off successfully'
      }
    },
    {
      name: 'Group Move Position',
      endpoint: '/group_move_pos_def',
      method: 'POST',
      description: 'Initiates group position movement',
      category: 'Motion Control',
      subcategory: 'Group Control',
      payload: {
        grp_idx: 0, // Unsigned Integer
        end_pos: [10.0, 20.0, 30.0], // 64-bit floating point array
        coord_type: 'joint', // String (joint or world)
        prcn: 1 // 8-bit Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Group position movement initiated'
      }
    },
    {
      name: 'Wait for Group Motion Completion',
      endpoint: '/group_wait_motion_done',
      method: 'POST',
      description: 'Initiates wait for motion completion',
      category: 'Motion Control',
      subcategory: 'Group Control',
      payload: {
        grp_idx: 0 // Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Group motion completed'
      }
    },
    {
      name: 'Get Group Beginning Position',
      endpoint: '/get_group_bgn_pos',
      method: 'POST',
      description: 'Initiates begin position for the following trajectory',
      category: 'Motion Control',
      subcategory: 'Group Control',
      payload: {
        grp_idx: 0, // Unsigned Integer
        coord_type: 'joint', // String (joint or world)
        vector: [0.0, 0.0, 0.0] // 64-bit floating vector
      },
      expectedResponse: {
        success: true,
        bgn_pos: [10.5, 20.5, 30.5],
        done: true
      }
    },
    
    // Motion Control - Conveyor Operations
    {
      name: 'Group Conveyor Intercept',
      endpoint: '/group_conv_intercept_def',
      method: 'POST',
      description: 'Initiates conveyor intercept operation',
      category: 'Motion Control',
      subcategory: 'Conveyor Operations',
      payload: {
        grp_idx: 0, // Unsigned Integer
        cnv_idx: 0, // Unsigned Integer
        prt_idx: 0, // Unsigned Integer
        label: 'part_a', // String
        drop_z: 10.5, // 64-bit Floating Point
        prcn: 1 // 8-bit Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Conveyor intercept initiated'
      }
    },
    {
      name: 'Group Conveyor Descend',
      endpoint: '/group_conv_descend_def',
      method: 'POST',
      description: 'Initiates conveyor descend operation',
      category: 'Motion Control',
      subcategory: 'Conveyor Operations',
      payload: {
        grp_idx: 0, // Unsigned Integer
        cnv_idx: 0, // Unsigned Integer
        prcn: 1 // 8-bit Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'Conveyor descend initiated'
      }
    },
    
    // Low-level Control - COE Operations
    {
      name: 'COE Write U32',
      endpoint: '/coe_wr_u32',
      method: 'POST',
      description: 'Initiates U32 write operation',
      category: 'Low-level Control',
      subcategory: 'COE Operations',
      payload: {
        slv_idx: 0, // Unsigned Integer
        index: 0x6040, // 16-bit Unsigned Integer (hex)
        sub_index: 0, // 8-bit Unsigned Integer
        val: 15 // 32-bit Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'U32 write operation completed'
      }
    },
    
    // Low-level Control - CIA402 Operations
    {
      name: 'Set CIA402 Operation Mode',
      endpoint: '/set_cia402_op_mode',
      method: 'POST',
      description: 'Initiates CIA402 operation mode setting',
      category: 'Low-level Control',
      subcategory: 'CIA402 Operations',
      payload: {
        slv_idx: 0, // Unsigned Integer
        op_mode: 8 // 8-bit Unsigned Integer
      },
      expectedResponse: {
        success: true,
        message: 'CIA402 operation mode set successfully'
      }
    }
  ];
}

export function getApiCalls(): ApiCall[] {
  const api = new ARCApi();
  const apiCalls: ApiCall[] = [];

  for (const method of Object.getOwnPropertyNames(api.constructor.prototype)) {
    if (method.startsWith('__')) continue;

    const descriptor = Object.getOwnPropertyDescriptor(api.constructor.prototype, method);
    if (!descriptor || typeof descriptor.value !== 'function') continue;

    const endpoint = method //.toLowerCase().replace('_', '/');
    const payload = {};
    const expectedResponse = {};

    apiCalls.push({
      name: method,
      endpoint,
      method: 'POST',
      description: '',
      category: '',
      payload,
      expectedResponse,
    });
  }

  return apiCalls;
  }

/**
 * Returns a filtered list of API calls based on category
 */
export function getApiCallsByCategory(category: string): ApiCall[] {
  return getApiCalls().filter(apiCall => apiCall.category === category);
}

/**
 * Returns a filtered list of API calls based on subcategory
 */
export function getApiCallsBySubcategory(subcategory: string): ApiCall[] {
  return getApiCalls().filter(apiCall => apiCall.subcategory === subcategory);
}

/**
 * Returns a list of all categories
 */
export function getCategories(): string[] {
  const categories = new Set<string>();
  getApiCalls().forEach(apiCall => {
    categories.add(apiCall.category);
  });
  return Array.from(categories);
}

/**
 * Returns a list of all subcategories for a given category
 */
export function getSubcategories(category: string): string[] {
  const subcategories = new Set<string>();
  getApiCalls()
    .filter(apiCall => apiCall.category === category)
    .forEach(apiCall => {
      if (apiCall.subcategory) {
        subcategories.add(apiCall.subcategory);
      }
    });
  return Array.from(subcategories);
}
