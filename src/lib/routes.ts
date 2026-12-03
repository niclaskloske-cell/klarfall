/** Zentrale Routen-Helfer (statischer Export: Detailseiten über Query-Parameter). */
export const caseHref = (id: string) => `/faelle/details/?id=${encodeURIComponent(id)}`;
export const documentHref = (id: string) => `/dokumente/?doc=${encodeURIComponent(id)}`;
export const contractHref = (id: string) => `/vertraege/?vertrag=${encodeURIComponent(id)}`;
