import { emptyProfile, findMatches, shadeLabel, type Catalogue, type Evidence, type Fit, type Profile } from "@khuelay/core";
import { useEffect, useMemo, useState } from "react";
import { deleteProfile, loadProfile, saveProfile } from "../storage/profile.ts";
import ShadePicker from "./ShadePicker.tsx";
import Swatch from "./Swatch.tsx";
import styles from "./Matcher.module.css";

const FITS: [Fit, string][] = [
  ["great", "Great match"],
  ["light", "A bit too light"],
  ["dark", "A bit too dark"],
  ["warm", "Too warm"],
  ["cool", "Too cool"],
];

function describe(evidence: Evidence): string {
  switch (evidence.kind) {
    case "rated":
      return `${Math.round((evidence.matched / evidence.total) * 100)}% said it matched (${evidence.total} ratings)`;
    case "same-code":
      return `Same shade code from the same brand (${evidence.code})`;
    case "estimate":
      return "Estimate, based on swatch colour only";
  }
}

export default function Matcher() {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [failed, setFailed] = useState(false);
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [unsaved, setUnsaved] = useState(false);
  const [productId, setProductId] = useState("");
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    Promise.all([import("@khuelay/core/catalogue"), loadProfile()]).then(
      ([module, saved]) => {
        setCatalogue(module.catalogue);
        setProfile(saved);
      },
      () => setFailed(true),
    );
  }, []);

  const brands = useMemo(
    () => (catalogue ? [...Map.groupBy(catalogue.products, (product) => product.brand)] : []),
    [catalogue],
  );
  const matches = useMemo(
    () => (catalogue && productId ? findMatches(catalogue, { worn: profile.worn, productId, limit: 5 }) : []),
    [catalogue, profile, productId],
  );

  if (failed) return <p role="alert">The shades couldn't be loaded. Check your connection and refresh the page.</p>;
  if (!catalogue) return <p>Loading shades…</p>;

  const update = (worn: Profile["worn"]) => {
    const next: Profile = { ...profile, worn };
    setProfile(next);
    void saveProfile(next).then((saved) => setUnsaved(!saved));
  };

  // Saved shades that are no longer in the catalogue are kept in the profile but not shown.
  const worn = profile.worn.flatMap((item) => {
    const shade = catalogue.shadeById.get(item.shadeId);
    return shade ? [{ ...item, shade }] : [];
  });
  const visible = showMore ? matches : matches.slice(0, 3);

  return (
    <div className={styles.matcher}>
      <section aria-labelledby="worn-heading">
        <h2 id="worn-heading">Shades you've worn</h2>
        <ShadePicker
          shades={catalogue.shades}
          onAdd={(shade) => {
            if (!profile.worn.some((item) => item.shadeId === shade.id)) {
              update([...profile.worn, { shadeId: shade.id, fit: "great" }]);
            }
          }}
        />
        <ul className={styles.list}>
          {worn.map(({ shade, fit }) => (
            <li key={shade.id} className={styles.item}>
              <Swatch hex={shade.hex} />
              <span className={styles.label}>
                <strong>{shadeLabel(shade)}</strong>
                <br />
                {shade.product.brand}, {shade.product.name}
              </span>
              <select
                className={styles.control}
                aria-label={`How well did ${shadeLabel(shade)} match you?`}
                value={fit}
                onChange={(event) =>
                  update(profile.worn.map((item) =>
                    item.shadeId === shade.id ? { ...item, fit: event.target.value as Fit } : item,
                  ))
                }
              >
                {FITS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <button
                type="button"
                className={styles.control}
                aria-label={`Remove ${shadeLabel(shade)}`}
                onClick={() => update(profile.worn.filter((item) => item.shadeId !== shade.id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        {worn.length === 1 && <p>Add another shade that suits you, if you have one. It improves the results.</p>}
        {unsaved && <p role="alert">Your browser didn't save this, so it will be gone when you leave.</p>}
      </section>

      <section aria-labelledby="target-heading">
        <h2 id="target-heading">Find your shade in</h2>
        <select
          className={`${styles.control} ${styles.wide}`}
          aria-labelledby="target-heading"
          value={productId}
          onChange={(event) => {
            setProductId(event.target.value);
            setShowMore(false);
          }}
        >
          <option value="">Choose a foundation</option>
          {brands.map(([brand, products]) => (
            <optgroup key={brand} label={brand}>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </section>

      <section aria-labelledby="results-heading">
        <h2 id="results-heading">Your top 3</h2>
        {worn.length === 0 || !productId ? (
          <p>Add a shade and choose a foundation to see your matches.</p>
        ) : matches.length === 0 ? (
          <p>There are no other shades in this foundation.</p>
        ) : (
          <>
            <ol className={styles.list}>
              {visible.map(({ shade, evidence }) => (
                <li key={shade.id} className={styles.item}>
                  <Swatch hex={shade.hex} />
                  <span className={styles.label}>
                    <strong>{shadeLabel(shade)}</strong>
                    <br />
                    {describe(evidence)}
                  </span>
                </li>
              ))}
            </ol>
            {!showMore && matches.length > 3 && (
              <button type="button" className={styles.control} onClick={() => setShowMore(true)}>
                See {matches.length - 3} more
              </button>
            )}
            <p className={styles.note}>
              Swatch colours are only a guide. Test a shade before you buy it. This prototype uses US shades from
              January 2021, so some may have changed.
            </p>
          </>
        )}
      </section>

      <p className={styles.note}>
        Your shades are saved on this device only.{" "}
        {profile.worn.length > 0 && (
          <button
            type="button"
            className={styles.control}
            onClick={() => {
              void deleteProfile();
              setProfile(emptyProfile());
            }}
          >
            Delete my data
          </button>
        )}
      </p>
    </div>
  );
}
