/**
 * Shopify Storefront API Integration Bridge (Vite + React / Next.js App Router)
 * Configure VITE_SHOPIFY_DOMAIN & VITE_SHOPIFY_STOREFRONT_TOKEN (or NEXT_PUBLIC_*)
 * in .env.local to connect live inventory, SKU checkout, and Shop Pay.
 */

export interface ShopifyConfig {
  domain: string;
  storefrontToken: string;
  apiVersion?: string;
}

export async function shopifyFetch<T>(
  cfg: ShopifyConfig,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const version = cfg.apiVersion ?? '2025-01';
  const res = await fetch(`https://${cfg.domain}/api/${version}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': cfg.storefrontToken
    },
    body: JSON.stringify({ query, variables })
  });
  if (!res.ok) throw new Error(`Shopify Storefront error: ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data as T;
}

export const PRODUCTS_BY_SKU_QUERY = /* GraphQL */ `
  query Products($first: Int = 24) {
    products(first: $first) {
      edges {
        node {
          id
          title
          handle
          description
          productType
          variants(first: 10) {
            edges {
              node {
                id
                sku
                title
                availableForSale
                quantityAvailable
                price { amount currencyCode }
              }
            }
          }
          images(first: 4) {
            edges { node { url altText } }
          }
        }
      }
    }
  }
`;

export const CREATE_CART_MUTATION = /* GraphQL */ `
  mutation CartCreate($lines: [CartLineInput!], $note: String) {
    cartCreate(input: { lines: $lines, note: $note }) {
      cart { id checkoutUrl }
      userErrors { field message }
    }
  }
`;
