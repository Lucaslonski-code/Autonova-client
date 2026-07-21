/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  FieldErrors,
  FieldValues,
  Resolver,
} from 'react-hook-form';
import { z } from 'zod';

export const zodResolver = <T extends FieldValues>(
  schema: z.ZodType<T>
): Resolver<T> => {
  return async (values) => {
    const result = schema.safeParse(values);

    if (result.success) {
      return {
        values: result.data,
        errors: {},
      };
    }

    const errors: FieldErrors<T> = {};

    for (const issue of result.error.issues) {
      const path = issue.path.join('.');

      if (path) {
        errors[path as keyof T] = {
          type: 'validation',
          message: issue.message,
        } as never;
      }
    }

    return {
      values: {} as Record<string, never>,
      errors,
    };
  };
};

