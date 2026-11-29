"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { buildResultsSearchUrl } from "@/lib/results-search";

type DataSearchFormProps = {
  campaignId: string;
  initialValue: string;
};

export function DataSearchForm({ campaignId, initialValue }: DataSearchFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialValue);

  function apply(nextValue: string) {
    router.replace(buildResultsSearchUrl(searchParams.toString(), campaignId, nextValue));
  }

  return (
    <form
      className="w-full min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        apply(value);
      }}
    >
      <label htmlFor="results-contact-search" className="mb-2 block text-sm font-medium text-graphite">
        Rechercher par e-mail ou code de retrait
      </label>
      <div className="flex min-w-0 gap-2">
        <input
          id="results-contact-search"
          type="search"
          value={value}
          onChange={(event) => {
            const nextValue = event.target.value;
            setValue(nextValue);

            if (!nextValue) {
              apply("");
            }
          }}
          placeholder="E-mail ou code de retrait"
          className="min-w-0 w-full flex-1 rounded-[var(--okado-radius-control)] border border-border bg-white px-3 py-3 text-sm text-carbon outline-none focus:border-aubergine focus:ring-2 focus:ring-aubergine/15 sm:px-4"
        />
        {value ? (
          <button
            type="button"
            onClick={() => {
              setValue("");
              apply("");
            }}
            className="shrink-0 cursor-pointer rounded-[var(--okado-radius-control)] border border-border bg-white px-3 py-3 text-sm font-semibold text-carbon hover:bg-purple-haze sm:px-4"
          >
            Effacer
          </button>
        ) : null}
      </div>
    </form>
  );
}
