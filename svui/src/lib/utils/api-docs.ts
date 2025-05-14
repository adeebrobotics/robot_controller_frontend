/**
 * API Documentation Utility
 * Parses API documentation and formats it for use in documentation components
 */

import { getServer } from '$lib/api/server';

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
 * Returns a list of API calls from the API documentation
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
    
    // Add more API calls as needed...
  ];
}

/**
 * Returns a list of API calls dynamically generated from the API class
 */
export function getApiCalls(): ApiCall[] {
  try {
    const server = getServer();
    const apiCalls: ApiCall[] = [];

    for (const method of Object.getOwnPropertyNames(Object.getPrototypeOf(server))) {
      if (method.startsWith('_') || method === 'constructor') continue;

      const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(server), method);
      if (!descriptor || typeof descriptor.value !== 'function') continue;

      const endpoint = method;
      const payload = {};
      const expectedResponse = {};

      apiCalls.push({
        name: method,
        endpoint,
        method: method.startsWith('get') ? 'GET' : 'POST',
        description: '',
        category: determineCategory(method),
        payload,
        expectedResponse,
      });
    }

    return apiCalls;
  } catch (error) {
    console.warn('Unable to generate API calls dynamically:', error);
    return [];
  }
}

/**
 * Attempt to determine the category of an API method based on its name
 */
function determineCategory(methodName: string): string {
  if (methodName.startsWith('init') || methodName.includes('Network') || methodName.includes('Op')) {
    return 'Network and Initialization';
  }
  
  if (methodName.startsWith('axis') || methodName.startsWith('group')) {
    return 'Motion Control';
  }
  
  if (methodName.includes('conv')) {
    return 'Conveyor Control';
  }
  
  if (methodName.includes('Config')) {
    return 'Configuration';
  }
  
  return 'Other';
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