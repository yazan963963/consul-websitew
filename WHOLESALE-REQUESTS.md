# Wholesale request workflow

Implemented: customer-owned requests, admin status workflow and permissions,
server-side product/variant/quantity validation, immutable item snapshots,
atomic persistence and per-customer idempotency keys. Model prices are stored
as integer SAR halalas (nullable, never implicitly zero), applied per selling
unit to all model colors, and snapshotted by the database with each request.
Tax, shipping, payment collection and inventory reservation are not implemented.
These records are quotation/review requests, not confirmed paid purchases.

Apply `src/lib/supabase/migrations/20261212_wholesale_orders.sql`, followed by
`src/lib/supabase/migrations/20261212_model_prices.sql`, before publishing.
Only the service role may access the orders table or execute submission RPC.
Customer pages always filter by the authenticated customer ID; administrative
pages require orders.view, and status changes require orders.manage.

Lifecycle: pending -> reviewing -> quoted -> completed. Pending/reviewing/quoted
may be cancelled. Quoted means sales has sent a quotation separately, not that
this application has generated or emailed a priced quote. Completed does not
indicate online payment. State changes use an expected-state comparison.

Request lists now use database pagination (25 per page), exact request-number
search, status and Riyadh-date filters, with saved product subtotals. Customer
ownership constraints are applied before filtering and pagination. Request
detail pages include a print/save-as-PDF button and a print layout labelled as
a review/quotation request, not a tax invoice. Printing is user-initiated; no
files are automatically generated or uploaded. Signed quotations, finalized
tax/shipping totals, shipment tracking and payment integration remain future
work and need their own business rules and providers.

Per the user's request, no tests, build, browser purchase simulation or real
order submission were run for this implementation. Deployment providers may
perform their own automatic build when a commit is pushed.

Prices default to unpriced; no fabricated prices were assigned. A price is
between SAR 0.01 and 100000, at most two decimals, or blank (unpriced). Model
prices may be edited by users with existing catalog create/edit permissions.
Cart/checkout display product subtotals, not a finalized tax-inclusive invoice.
The database checks the displayed expected unit price against the current
model price and rejects stale submissions with price_changed. Client prices
are never used as the authoritative amount. Historical requests retain their
original prices, including unpriced legacy requests.

No tests, local builds, sample price changes or trial orders were run for the
pricing implementation, as specifically requested by the user.

The order-list/pagination/print continuation was also implemented without
running tests, local builds, print simulations or trial orders, per user request.

## Vertical section shopping layout

Section pages render catalog images in their original order as a vertical feed.
Published, independently managed models show images followed by model/unit price
and per-color minus/quantity/plus controls. Quantities initially display zero;
zero means unselected and there are no selection checkboxes. The first plus
uses the wholesale minimum; subsequent steps follow the model's order increment.
Decreasing from the minimum resets that color to zero. Unavailable colors have
no ordering controls. Adding selected colors still preserves independent cart
lines and the existing re-add/replacement behavior.

Multiple images of one model stay grouped to avoid duplicating its controls.
Unmapped legacy catalog images remain visible as display-only cards. They are
not silently converted into invented model/color/price records; ordering them
requires linking real model records via admin products. No tests, local builds,
browser interactions or trial orders were run for this layout change.

Unmapped image cards now have deterministic pseudo-random demo colors (4–6
per image) and independent zero-based quantity counters, per user request.
They are explicitly labelled as presentation-only: not actual colors or stock.
The demo controls never write products, stock, cart storage or orders. Their
add-to-cart control is disabled, with an additional early return in its handler.
Real model colors, prices and availability remain unchanged. No demo prices or
inventory quantities were fabricated. No tests or trial interactions were run.

## Preparing real models from section images

The protected admin route `/[locale]/admin/products/link-images` lists section
images and their model associations with warehouse/catalog/link-status filters,
metadata/model-code search, counts and 24-image pages. Image linkage reads only
model IDs, catalog IDs, codes, statuses and URLs, in batches; it does not need
private inventory or descriptions. Existing draft/published/archived models are
shown with edit links according to permissions. Creating a model still requires
catalogs.create, and editing requires catalogs.edit.

The create link opens the existing product editor with a catalog-validated image
preselected. It does not infer model names, SKUs, colors, prices or stock and
does not save anything until the user submits the form. New models remain
draft by default. After saving from this workflow, the user returns to that
catalog's image preparation list. Error redirects preserve the catalog/image
context. Existing model data and random presentation colors are unchanged.

No tests, local builds, browser trials, sample products or stock writes were
performed for this continuation, in accordance with the user's instruction.

## Product management and section browsing

The admin products workspace now has model/photo cards, counts, name/code/section
search, warehouse/catalog/status/pricing filters, price/code sorting and 24-model
pages. Its product summary query is paged in batches of 500 and excludes stock
JSON and long descriptions. Quick price/status editing requires catalogs.edit
on every submission, keeps all other fields unchanged, validates publish
prerequisites and uses optimistic comparisons to reject concurrent changes.
Archiving hides the model without deleting historical request snapshots.

Public section pages have a sticky name/code search and filters for real models
or available-to-order models. Availability is a boolean computed server-side;
stock quantities are not passed to the browser. Random presentation-only image
cards are excluded from orderable-only results. Filtered cards stay mounted but
hidden so unsaved per-color quantities are retained when filters change.

No tests, local builds, product edits, browser trials or trial orders were run
for these additions, as requested. Deployment builds are provider-managed.

## Public storefront design refresh

The customer-facing homepage now combines an editorial black/champagne-gold
hero with uncropped catalog images, actual catalog/image/location counts,
direct warehouse links, a searchable collection browser and account/cart/request
shortcuts. Warehouse cards and catalog cards were redesigned with captions
outside images. Home and catalog-library filters support actual warehouse
assignments, Arabic-normalized search, company/name/update sorting, grid/list
views and 12-collection pages. Existing category records remain unchanged.

The storefront has a mobile bottom navigation (home, collections, cart,
warehouses, account) and a simplified responsive header. Cart badges share the
existing storage event mechanism. Safe-area spacing prevents the bottom bar
from covering page content. The public palette was updated without changing
the admin palette; existing logo, contact/social settings and theme support
remain in use. No new animation library or product imagery was introduced.

No tests, local builds, visual browser checks or trial orders were performed
for this storefront work, in accordance with the user's standing instruction.
