import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { loadBusiness, loadBusinesses, loadHome, loadNewsStory, loadPost, loadPosts, loadTown, loadWhatsOn } from "./town.server";

export const getTown = createServerFn({ method: "GET" }).handler(() => loadTown());
export const getHome = createServerFn({ method: "GET" }).handler(() => loadHome());

export const getBusinesses = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().max(100).optional(), category: z.string().max(60).optional(), neighbourhood: z.string().max(60).optional() }).parse(d))
  .handler(({ data }) => loadBusinesses(data));

export const getBusiness = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().min(1).max(100) }).parse(d))
  .handler(({ data }) => loadBusiness(data.id));

export const getPosts = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ kind: z.string().max(40).optional() }).parse(d))
  .handler(({ data }) => loadPosts(data.kind));

export const getPost = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().min(1).max(100) }).parse(d))
  .handler(({ data }) => loadPost(data.id));

export const getWhatsOn = createServerFn({ method: "GET" }).handler(() => loadWhatsOn());

export const getNewsStory = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().min(1).max(100) }).parse(d))
  .handler(({ data }) => loadNewsStory(data.id));
