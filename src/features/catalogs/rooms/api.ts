import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import { roomListSchema, roomSchema, type Room, type RoomFilters, type RoomList } from "./types";

export async function listRooms(token: string, { q, status, branch_id, page }: RoomFilters): Promise<RoomList> {
  return roomListSchema.parse(await apiGet(`/rooms${toQueryString({ q, status, branch_id, page })}`, token));
}

export async function getRoom(token: string, id: string): Promise<Room> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: roomSchema }).parse(await apiGet(`/rooms/${id}`, token));
  return data;
}
