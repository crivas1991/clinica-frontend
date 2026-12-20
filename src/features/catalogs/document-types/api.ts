import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import type { CatalogListFilters } from "../components/CatalogFilters";

import { documentTypeListSchema, documentTypeSchema, type DocumentType } from "./types";

export async function listDocumentTypes(token: string, { q, status, page }: CatalogListFilters) {
  return documentTypeListSchema.parse(await apiGet(`/document-types${toQueryString({ q, status, page })}`, token));
}

/** Active entries in order. */
export async function listDocumentTypeOptions(token: string): Promise<DocumentType[]> {
  const { data } = z.object({ data: z.array(documentTypeSchema) }).parse(await apiGet("/document-types/options", token));
  return data;
}

export async function getDocumentType(token: string, id: string): Promise<DocumentType> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: documentTypeSchema }).parse(await apiGet(`/document-types/${id}`, token));
  return data;
}
