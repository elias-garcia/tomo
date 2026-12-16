import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from "astro";
import { appIcons, renderAppIcon } from "../lib/app-icons.ts";

export const getStaticPaths = (() =>
  appIcons.map((icon) => ({
    params: { icon: icon.name },
    props: { icon },
  }))) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(new Uint8Array(await renderAppIcon(props.icon)), {
    headers: { "Content-Type": "image/png" },
  });
