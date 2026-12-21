# Data model

This document describes the database tables of My Fridge and how they are connected. It is the plan for the database. The tables themselves are created in the next modules.

## Key ideas

- **A household is the boundary.** Every table with household data has a `household_id` column. A user can see only the rows of the households they belong to.
- **Product vs batch.** A product is a catalog card: "Cheese pancakes, counted in pieces". A batch is a real amount in a real place: "40 pieces in the freezer, added on December 1". The stock of a product is the sum of its batches.
- **Movements are the history.** Every change of a batch is saved as a movement. The activity log is built from movements.
- **Quantities are integers in a base unit.** Pieces, grams or milliliters. 1.5 kg of rice is stored as `1500`. This avoids rounding errors.
- **IDs are UUIDs.** A UUID can't be guessed, unlike `1`, `2`, `3`.

## Diagram

The lines from `households` to `stock_batches` and `stock_movements` are not drawn, to keep the diagram readable. These tables still have a `household_id` column.

```mermaid
erDiagram
    users ||--o{ memberships : "belongs to"
    households ||--o{ memberships : "has members"
    households ||--o{ invites : has
    households ||--o{ locations : has
    households ||--o{ categories : has
    households ||--o{ products : has
    households ||--o{ shopping_items : has
    categories |o--o{ products : groups
    locations |o--o{ products : "default place of"
    products ||--o{ stock_batches : "stored as"
    locations ||--o{ stock_batches : holds
    stock_batches ||--o{ stock_movements : "changed by"
    users ||--o{ stock_movements : makes
    products |o--o{ shopping_items : "linked to"
    users |o--o{ shopping_items : buys
    users ||--o{ push_subscriptions : has

    users {
        uuid id PK
        text email
        text name
        text locale "ru or en"
    }
    households {
        uuid id PK
        text name
        timestamptz created_at
    }
    memberships {
        text user_id PK, FK
        uuid household_id PK, FK
        enum role "owner or member"
        timestamptz created_at
    }
    invites {
        uuid id PK
        uuid household_id FK
        text token_hash
        text role
        timestamptz expires_at
    }
    locations {
        uuid id PK
        uuid household_id FK
        text name
        text kind "fridge, freezer, pantry or supplies"
    }
    categories {
        uuid id PK
        uuid household_id FK
        text name
    }
    products {
        uuid id PK
        uuid household_id FK
        uuid category_id FK
        uuid default_location_id FK
        text name
        text unit "pcs, g, ml or pack"
        int min_quantity
        boolean track_expiry
        boolean is_homemade
    }
    stock_batches {
        uuid id PK
        uuid household_id FK
        uuid product_id FK
        uuid location_id FK
        int initial_quantity
        int quantity
        timestamptz added_at
        date expires_on "optional"
        int price_cents "optional"
    }
    stock_movements {
        uuid id PK
        uuid household_id FK
        uuid batch_id FK
        uuid user_id FK
        text type "add, consume, discard, move or adjust"
        int delta
        timestamptz created_at
    }
    shopping_items {
        uuid id PK
        uuid household_id FK
        uuid product_id FK "optional"
        text title
        int quantity
        text source "manual or auto"
        uuid bought_by FK "optional"
        timestamptz bought_at "optional"
    }
    push_subscriptions {
        uuid id PK
        uuid user_id FK
        text endpoint
        text p256dh
        text auth
        text device
    }
```

## Notes

- The `users` table will be created by the auth library in module 16. Its exact name and columns may change.
- `memberships` connects users and households. One user can be in many households, and one household can have many users. This is a many-to-many relationship. The pair (`user_id`, `household_id`) is the primary key, so a user can be in the same household only once.
- Money is stored in cents (`price_cents`) for the same reason as quantities: integers have no rounding errors.
