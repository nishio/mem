import { GetStaticProps, GetStaticPaths } from "next";
import Head from "next/head";
import { parse } from "@progfay/scrapbox-parser";
import { Page } from "../../components/Page";
import { Breadcrumb, PrevNext } from "../../utils/book_navigation";
import Link from "next/link";
import { fetchScrapboxPage } from "../../utils/scrapboxApi";
import { TPageProps } from "../../utils/TPageProps";
import { RelatedPages } from "../../components/RelatedPages";

// Pages are fetched from the Scrapbox API on first request and regenerated
// at most once a day after that (only when the page is requested).
const REVALIDATE_SECONDS = 60 * 60 * 24;

export const getStaticProps: GetStaticProps<TPageProps> = async (ctx) => {
  const project = "nishio";
  const page = ctx.params!!.page as string;
  if (page === "favicon.ico") {
    throw new Error("404");
  }
  // Throws on API errors other than 404, so that the error is not cached for a
  // day. The last successfully generated page keeps being served meanwhile.
  const json = await fetchScrapboxPage(project, page);

  // The page does not exist on Scrapbox: return a real 404. The 404 is
  // cached like a page and checked again at most once a day.
  if (json === null) {
    return {
      notFound: true,
      revalidate: REVALIDATE_SECONDS,
    };
  }

  // Handle case when API returns invalid data
  if (!json.lines || !Array.isArray(json.lines)) {
    return {
      props: {
        date: Date.now(),
        content: parse(""),
        exists: false,
        project,
        page: ctx.params!!.page as string,
        json: {
          image: "",
          descriptions: [],
          lines: [],
          links: [],
          relatedPages: { links1hop: [], links2hop: [] },
        },
      },
      revalidate: REVALIDATE_SECONDS,
    };
  }

  const text = json.lines.map((line) => line.text).join("\n");

  return {
    props: {
      date: Date.now(),
      content: parse(text),
      exists: true,
      project,
      page: ctx.params!!.page as string,
      json: json,
    },
    revalidate: REVALIDATE_SECONDS,
  };
};

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: [],
    fallback: "blocking",
  };
};

export const toHideRelatedPages = new Set();
toHideRelatedPages.add("Engineer's way of creating knowledge");

const Tweet = (props: { title: string }) => {
  const onTweet = () => {
    const url = document.location.href;
    const api = `https://twitter.com/intent/tweet?url=${url}&text=${props.title}`;
    window.open(api, "_blank");
  };
  return <button onClick={onTweet}>Tweet</button>;
};

const View = (props: TPageProps) => {
  const title = decodeURIComponent(props.page).replace(/_/g, " ");
  const trans_url = `https://mem-nhiro-org.translate.goog/${props.page}?_x_tr_sl=en&_x_tr_tl=zh-CN&_x_tr_hl=en&_x_tr_pto=wapp`;
  const description = props.json.descriptions
    .map((line) => line.replace(/\[.*?\]/g, ""))
    .join(" ");

  return (
    <>
      <Head>
        <title>{title} - NISHIO Hirokazu</title>
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="nishio" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={props.json.image} />
      </Head>
      <div className="document-header">
        <Link href="/">
          <a id="to-top">NISHIO Hirokazu</a>
        </Link>
        <a className="header-util" href={trans_url}>
          [Translate]
        </a>
      </div>
      <div style={{ display: "flex" }}>
        <Page blocks={props.content} hide_title={false}>
          {PrevNext(title)}
          {Breadcrumb(title)}
          <Tweet title={title} />
        </Page>
        <RelatedPages title={title} props={props} />
      </div>
      <div className="page">
        "<strong>Engineer's way of creating knowledge</strong>" the English
        version of my book is now available on{" "}
        <Link href="/Engineer's_way_of_creating_knowledge">
          [Engineer's way of creating knowledge]
        </Link>
        <br />
        <img src="https://gyazo.com/9ae63458a8653dd1fc31c864f5f9acf4/max_size/400"></img>
      </div>
      <hr></hr>
      <div>
        (C)NISHIO Hirokazu / Converted from{" "}
        <a
          href={`https://scrapbox.io/${props.project}/${props.page}`}
          target="_blank"
        >
          [Scrapbox]
        </a>{" "}
        at <time>{new Date(props.date).toLocaleString()}</time>
        <a
          href={`sbporter://scrapbox.io/${props.project}/${props.page}`}
          target="_blank"
          id="porter"
        >
          [Edit]
        </a>
      </div>
    </>
  );
};

export default View;
