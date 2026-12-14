// Both the illustrated portraits and the 3D fleece use the resident's saved
// meter. A freshly washed coat stays spotless for the first few points.
export const dirtLevel = clean => Math.min(1,Math.max(0,(90-clean)/70));
