import data from "../catalog/generated/metadata.json";
import { validateNativeMetadata } from "../style/metadata";
import { baseBindings } from "./base-bindings";
import { availableNativePreviews, createBindingRegistry } from "./binding";
import { radixBindings } from "./radix-bindings";

export const previewMetadata = validateNativeMetadata(data);
export const previewBindings = createBindingRegistry([...baseBindings, ...radixBindings]);
export const nativePreviews = availableNativePreviews(previewMetadata, previewBindings);
