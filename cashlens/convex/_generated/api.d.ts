/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as activityLog from "../activityLog.js";
import type * as csvExtract from "../csvExtract.js";
import type * as forecast from "../forecast.js";
import type * as http from "../http.js";
import type * as invoiceExtract from "../invoiceExtract.js";
import type * as mutations from "../mutations.js";
import type * as queries from "../queries.js";
import type * as review from "../review.js";
import type * as seed from "../seed.js";
import type * as stripe from "../stripe.js";
import type * as subscriptions from "../subscriptions.js";
import type * as testApiKey from "../testApiKey.js";
import type * as uploads from "../uploads.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  activityLog: typeof activityLog;
  csvExtract: typeof csvExtract;
  forecast: typeof forecast;
  http: typeof http;
  invoiceExtract: typeof invoiceExtract;
  mutations: typeof mutations;
  queries: typeof queries;
  review: typeof review;
  seed: typeof seed;
  stripe: typeof stripe;
  subscriptions: typeof subscriptions;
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
