/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ZodSchema } from 'zod';

export const zodResolver = (schema: ZodSchema) => {
  return async (values: any) => {
    try {
      const data = schema.parse(values);
      return {
        values: data,
        errors: {},
      };
    } catch (error: any) {
      const formattedErrors: Record<string, { message: string }> = {};
      
      if (error.errors) {
        error.errors.forEach((err: any) => {
          const path = err.path.join('.');
          formattedErrors[path] = {
            message: err.message,
          };
        });
      }

      return {
        values: {},
        errors: formattedErrors,
      };
    }
  };
};
