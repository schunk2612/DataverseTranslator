/** The kind of FormXml element a {@link FormXmlLabel} was extracted from. */
export type FormXmlLabelElementType = "Tab" | "Section" | "Cell";

/** A single translatable label found inside a form's FormXml. */
export interface FormXmlLabel {
  elementType: FormXmlLabelElementType;
  /** Stable identifier of the owning element within the FormXml (its `id` attribute). */
  objectId: string;
  /** A human readable identifier (the element's `name`/`datafieldname` attribute, or `objectId` as fallback). */
  name: string;
  /** The label text per LCID, as found in the element's `<labels>` node. */
  labelsByLcid: Map<number, string>;
}

/**
 * Parses and updates the translatable tab, section and field/cell labels embedded in a form's FormXml.
 *
 * FormXml represents tabs as `form/tabs/tab`, sections as
 * `form/tabs/tab/columns/column/sections/section` and field label overrides as
 * `.../section/rows/row/cell` elements. Each of these elements may carry a `<labels>` child containing
 * one `<label description="..." languagecode="..." />` per language. Cells without an own `<labels>`
 * node inherit the bound column's default display name and are not translatable here. The exact shape
 * can differ slightly between form types and Dataverse versions, so parsing is defensive: missing
 * nodes are skipped instead of throwing.
 */

/** Extracts all translatable tab, section and cell labels from the given FormXml. */
export function extractLabels(formXml: string): FormXmlLabel[] {
  const labels: FormXmlLabel[] = [];
  if (!formXml.trim()) {
    return labels;
  }

  const root = parseFormXml(formXml);
  if (!root) {
    return labels;
  }

  for (const tab of Array.from(root.querySelectorAll("tab"))) {
    tryAddLabel(labels, tab, "Tab", nameFromAttribute(tab, "name"));
  }
  for (const section of Array.from(root.querySelectorAll("section"))) {
    tryAddLabel(labels, section, "Section", nameFromAttribute(section, "name"));
  }
  for (const cell of Array.from(root.querySelectorAll("cell"))) {
    const control = cell.querySelector("control");
    const name = control?.getAttribute("datafieldname") ?? nameFromAttribute(cell, "id");
    tryAddLabel(labels, cell, "Cell", name);
  }

  return labels;
}

/**
 * Returns a copy of `formXml` with the label text for `objectId` and `lcid` set to `text`, creating
 * the label entry if it does not yet exist. Returns `formXml` unchanged if no tab/section/cell with
 * `objectId` is found or the document could not be parsed.
 */
export function applyLabel(formXml: string, objectId: string, lcid: number, text: string): string {
  if (!formXml.trim()) {
    return formXml;
  }

  const root = parseFormXml(formXml);
  if (!root) {
    return formXml;
  }

  const target = Array.from(root.querySelectorAll("tab, section, cell")).find(
    (el) => el.getAttribute("id")?.toLowerCase() === objectId.toLowerCase(),
  );
  if (!target) {
    return formXml;
  }

  let labelsElement = target.querySelector(":scope > labels");
  if (!labelsElement) {
    labelsElement = target.ownerDocument.createElement("labels");
    target.insertBefore(labelsElement, target.firstChild);
  }

  const languageCodeString = String(lcid);
  const existingLabel = Array.from(labelsElement.querySelectorAll("label")).find(
    (l) => l.getAttribute("languagecode") === languageCodeString,
  );

  if (existingLabel) {
    existingLabel.setAttribute("description", text);
  } else {
    const labelElement = target.ownerDocument.createElement("label");
    labelElement.setAttribute("description", text);
    labelElement.setAttribute("languagecode", languageCodeString);
    labelsElement.appendChild(labelElement);
  }

  return new XMLSerializer().serializeToString(root.ownerDocument);
}

function tryAddLabel(
  labels: FormXmlLabel[],
  element: Element,
  elementType: FormXmlLabelElementType,
  name: string,
): void {
  const objectId = element.getAttribute("id");
  if (!objectId) {
    return;
  }

  const labelsByLcid = new Map<number, string>();
  const labelsElement = element.querySelector(":scope > labels");
  if (labelsElement) {
    for (const labelNode of Array.from(labelsElement.querySelectorAll("label"))) {
      const languageCode = labelNode.getAttribute("languagecode");
      const description = labelNode.getAttribute("description");
      if (languageCode !== null && description !== null) {
        labelsByLcid.set(Number(languageCode), description);
      }
    }
  }

  if (labelsByLcid.size === 0) {
    return;
  }

  labels.push({ elementType, objectId, name, labelsByLcid });
}

function nameFromAttribute(element: Element, attributeName: string): string {
  return element.getAttribute(attributeName) ?? element.getAttribute("id") ?? "";
}

function parseFormXml(formXml: string): Element | null {
  const document = new DOMParser().parseFromString(formXml, "application/xml");
  if (document.querySelector("parsererror") || !document.documentElement) {
    return null;
  }
  return document.documentElement;
}
