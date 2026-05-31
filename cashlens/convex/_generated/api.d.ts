/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as csvExtract from "../csvExtract.js";
import type * as forecast from "../forecast.js";
import type * as invoiceExtract from "../invoiceExtract.js";
import type * as mutations from "../mutations.js";
import type * as queries from "../queries.js";
import type * as review from "../review.js";
import type * as seed from "../seed.js";
import type * as testApiKey from "../testApiKey.js";
import type * as uploads from "../uploads.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  csvExtract: typeof csvExtract;
  forecast: typeof forecast;
  invoiceExtract: typeof invoiceExtract;
  mutations: typeof mutations;
  queries: typeof queries;
  review: typeof review;
  seed: typeof seed;
  testApiKey: typeof testApiKey;
  uploads: typeof uploads;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
