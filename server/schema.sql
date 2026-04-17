-- ============================================================
-- GambiiBite — PostgreSQL Schema (Neon)
-- Run once via Neon SQL editor or psql
-- ============================================================

-- ADMINS
CREATE TABLE IF NOT EXISTS admins (
    id         SERIAL PRIMARY KEY,
    username   VARCHAR(100) NOT NULL UNIQUE,
    email      VARCHAR(150) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ  DEFAULT NOW()
);

-- FOOD ITEMS
CREATE TABLE IF NOT EXISTS food_items (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(150) NOT NULL,
    category     VARCHAR(50)  NOT NULL CHECK (category IN ('Breakfast','Lunch','Dinner','Snacks','Drinks')),
    price        NUMERIC(10,2) NOT NULL,
    image        VARCHAR(500)  DEFAULT '',
    description  TEXT,
    available    BOOLEAN       DEFAULT TRUE,
    created_at   TIMESTAMPTZ   DEFAULT NOW()
);

-- ORDERS
CREATE TABLE IF NOT EXISTS orders (
    id             SERIAL PRIMARY KEY,
    order_ref      VARCHAR(50)  NOT NULL UNIQUE,
    customer_name  VARCHAR(150) DEFAULT 'Guest',
    items          JSONB        NOT NULL,
    total          NUMERIC(10,2) NOT NULL,
    order_type     VARCHAR(20)  NOT NULL CHECK (order_type IN ('Eat-in','Takeaway')),
    payment        VARCHAR(20)  NOT NULL CHECK (payment IN ('Cash','M-Pesa','Card')),
    status         VARCHAR(20)  DEFAULT 'Pending' CHECK (status IN ('Pending','Preparing','Completed')),
    status_history JSONB        DEFAULT '[]',
    created_at     TIMESTAMPTZ  DEFAULT NOW()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_orders_status  ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_ref     ON orders(order_ref);
CREATE INDEX IF NOT EXISTS idx_food_category  ON food_items(category);
CREATE INDEX IF NOT EXISTS idx_food_available ON food_items(available);
