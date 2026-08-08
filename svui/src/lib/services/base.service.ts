import type { CmdRspRslt } from '../api/types/common';

export interface ServiceResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}

export class BaseService {
    protected async handleResponse<T>(response: Promise<T>): Promise<ServiceResponse<T>> {
        try {
            const data = await response;
            return {
                success: this.isSuccessful(data),
                data
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            };
        }
    }

    protected isSuccessful(response: unknown): boolean {
        if (response && typeof response === 'object') {
            // Check if response is CmdRspRslt type
            if ('done' in response) {
                return (response as CmdRspRslt).done;
            }
            // Check if response has rslt field (most API responses)
            if ('rslt' in response) {
                return (response as { rslt: number }).rslt === 0;
            }
        }
        return true; // For responses without status indicators
    }

    protected async retry<T>(
        operation: () => Promise<T>,
        maxAttempts = 1, // absolutely non of the backend commands are meant to pass on subsequent retries, if any of them fail they will fail again.
        delayMs = 1000
    ): Promise<T> {
        let lastError: Error | undefined;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error instanceof Error ? error : new Error('Unknown error');
                if (attempt === maxAttempts) break;
                
                await new Promise(resolve => setTimeout(resolve, delayMs));
            }
        }

        throw lastError || new Error('Operation failed after multiple attempts');
    }

    protected validateIndex(index: number, max: number, name: string): void {
        if (index < 0 || index >= max) {
            throw new Error(`Invalid ${name} index: ${index}. Must be between 0 and ${max - 1}`);
        }
    }
}
