import { GetStaticProps, GetStaticPaths } from "next";
import Head from "next/head";
import { parse, Page as PageType } from "@progfay/scrapbox-parser";
import { Page } from "../components/Page";
import { fetchScrapboxPage } from "../utils/scrapboxApi";
import { TScrapboxPageJSON } from "../utils/TScrapboxPageJSON";

type Props = {
  date: number;
  content: PageType;
  exists: boolean;
  json: TScrapboxPageJSON;
};

export const getStaticProps: GetStaticProps<Props> = async (ctx) => {
  const json = await fetchScrapboxPage("nishio", "INDEX_FOR_VERCEL");
  if (json === null) {
    throw new Error("INDEX_FOR_VERCEL is not found on Scrapbox");
  }
  const text = json.lines.map((line) => line.text).join("\n");

  return {
    props: {
      date: Date.now(),
      content: parse(text),
      exists: true,
      json: json,
    },
    // Fetched from the Scrapbox API; regenerate at most once a day.
    revalidate: 60 * 60 * 24,
  };
};

export default function TopPage(props: Props) {
  return (
    <>
      <Head>
        <title>NISHIO Hirokazu</title>
      </Head>
      <div className="document-header">NISHIO Hirokazu</div>

      <Page blocks={props.content} hide_title={true} />
    </>
  );
}
