import { shadeLabel, type Shade } from "@khuelay/core";
import { useId, useMemo, useState } from "react";
import Swatch from "./Swatch.tsx";
import styles from "./ShadePicker.module.css";

const MAX_RESULTS = 8;

const normalise = (text: string) =>
  text.normalize("NFKD").replace(/[\p{M}'’]/gu, "").toLowerCase();

interface Props {
  shades: Shade[];
  onAdd: (shade: Shade) => void;
}

export default function ShadePicker({ shades, onAdd }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const index = useMemo(
    () => shades.map((shade) => ({
      shade,
      label: normalise(shadeLabel(shade)).split(" "),
      text: normalise(`${shade.product.brand} ${shade.product.name} ${shadeLabel(shade)}`),
    })),
    [shades],
  );

  const words = normalise(query).split(/\s+/).filter(Boolean);
  const results = useMemo(() => {
    if (words.length === 0) return [];
    // Shades whose own code or name was typed come first, so "185" finds 185 before 1850.
    return index
      .filter(({ text }) => words.every((word) => text.includes(word)))
      .map((item) => ({ ...item, exact: words.filter((word) => item.label.includes(word)).length }))
      .sort((a, b) => b.exact - a.exact);
  }, [index, words.join(" ")]);
  const shown = results.slice(0, MAX_RESULTS);

  return (
    <div>
      <label htmlFor={id}>Search by brand, foundation or shade</label>
      <input
        id={id}
        className={styles.input}
        type="search"
        autoComplete="off"
        placeholder="For example, MAC Studio Fix NC20"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p className={styles.status} role="status">
        {words.length > 0 &&
          (results.length === 0
            ? "No shades found. Try fewer words."
            : results.length > shown.length
              ? `Showing ${shown.length} of ${results.length}. Add more words to narrow it down.`
              : `${results.length} found`)}
      </p>
      <ul className={styles.results}>
        {shown.map(({ shade }) => (
          <li key={shade.id}>
            <button
              type="button"
              className={styles.result}
              onClick={() => {
                onAdd(shade);
                setQuery("");
              }}
            >
              <Swatch hex={shade.hex} />
              <span>
                <strong>{shadeLabel(shade)}</strong>
                <br />
                {shade.product.brand}, {shade.product.name}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
