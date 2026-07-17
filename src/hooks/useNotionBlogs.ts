import { useCallback, useEffect, useState } from 'react';

// Content team adds new blogs directly in Notion — auto-appears here.

export type Blog = {
  id: string;
  title: string;
  category: string;
  date: string; // ISO date string
  excerpt: string;
};

// Expo only exposes env vars prefixed with EXPO_PUBLIC_ to the client bundle.
const NOTION_API_KEY = process.env.EXPO_PUBLIC_NOTION_API_KEY;
const NOTION_DATABASE_ID = process.env.EXPO_PUBLIC_NOTION_DATABASE_ID;
const NOTION_VERSION = '2022-06-28';

type NotionPage = {
  id: string;
  properties: Record<string, any>;
};

function plainText(rich: any[] | undefined): string {
  if (!Array.isArray(rich)) return '';
  return rich.map((t) => t?.plain_text ?? '').join('');
}

function mapPage(page: NotionPage): Blog {
  const props = page.properties ?? {};
  // This database uses ALL-CAPS property names (TITLE, CATEGORY, DATE, TEXT);
  // fall back to the title-cased spec names in case they're renamed later.
  const titleProp = props.TITLE ?? props.Title;
  const categoryProp = props.CATEGORY ?? props.Category;
  const dateProp = props.DATE ?? props.Date;
  const excerptProp = props.TEXT ?? props.Excerpt;

  const title = plainText(titleProp?.title) || 'Untitled';
  const category = categoryProp?.select?.name ?? 'Skincare';
  const date = dateProp?.date?.start ?? '';
  const excerpt = plainText(excerptProp?.rich_text);
  return { id: page.id, title, category, date, excerpt };
}

/**
 * Fetch the readable paragraph/heading text of a Notion page (the article body).
 * Returns an array of text blocks. Falls back to [] on any error.
 */
export async function fetchNotionPageBlocks(pageId: string): Promise<string[]> {
  if (!NOTION_API_KEY) return [];
  try {
    const res = await fetch(
      `https://api.notion.com/v1/blocks/${pageId}/children?page_size=100`,
      {
        headers: {
          Authorization: `Bearer ${NOTION_API_KEY}`,
          'Notion-Version': NOTION_VERSION,
        },
      },
    );
    if (!res.ok) return [];
    const json = await res.json();
    const out: string[] = [];
    for (const block of json.results ?? []) {
      const type = block.type;
      const rich = block[type]?.rich_text;
      const text = plainText(rich);
      if (text) out.push(text);
    }
    return out;
  } catch {
    return [];
  }
}

export type UseNotionBlogs = {
  blogs: Blog[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
};

export function useNotionBlogs(): UseNotionBlogs {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (!NOTION_API_KEY || !NOTION_DATABASE_ID) {
      setLoading(false);
      setError('Notion not configured');
      return;
    }

    try {
      const res = await fetch(
        `https://api.notion.com/v1/databases/${NOTION_DATABASE_ID}/query`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${NOTION_API_KEY}`,
            'Notion-Version': NOTION_VERSION,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            // Sort on the DATE property that exists in this database.
            sorts: [{ property: 'DATE', direction: 'descending' }],
            page_size: 10,
          }),
        },
      );

      if (!res.ok) throw new Error(`Notion request failed (${res.status})`);
      const json = await res.json();
      const results: NotionPage[] = json.results ?? [];
      setBlogs(results.map(mapPage));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load articles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { blogs, loading, error, refetch: load };
}
