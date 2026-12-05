import { DEFAULT_ICON, DEFAULT_SECTIONS, SECTIONS } from "./const";
import { localize, type Key } from "./localize";
import type { CardConfig, HomeAssistant } from "./types";

// Drawn by Home Assistant's own form, so the card ships no editor element
export const configForm = () => ({
  schema: [
    { name: "device_id", required: true, selector: { device: { integration: "hgsmart" } } },
    { name: "title", selector: { text: {} } },
    { name: "icon", selector: { icon: { placeholder: DEFAULT_ICON } } },
    {
      name: "sections",
      selector: {
        select: {
          multiple: true,
          reorder: true,
          options: SECTIONS.map((s) => ({ value: s, label: localize(undefined, `section.${s}`) })),
        },
      },
    },
    { name: "confirm_feed", selector: { boolean: {} } },
    {
      type: "expandable",
      name: "bowls",
      title: localize(undefined, "editor.bowls"),
      schema: [
        { name: "left", selector: { text: {} } },
        { name: "right", selector: { text: {} } },
      ],
    },
  ],
  computeLabel: (s: { name: string }) => localize(undefined, `editor.${s.name}` as Key),
  computeHelper: (s: { name: string }) =>
    s.name === "sections" ? localize(undefined, "editor.sections_helper") : undefined,
});

export const stubConfig = (hass: HomeAssistant): CardConfig => {
  const entity = Object.values(hass.entities).find((e) => e.platform === "hgsmart" && e.device_id);
  return { device_id: entity?.device_id ?? "", sections: [...DEFAULT_SECTIONS] };
};
