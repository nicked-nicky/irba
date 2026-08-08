-- Enable extension required for mixing integer (=) and range (&&) operators in GiST indexes
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- USERS & SESSIONS (Existing)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    telegram_id TEXT NOT NULL UNIQUE,
    username TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ROOMS (New)
CREATE TABLE IF NOT EXISTS rooms (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL, -- e.g., "Interrogation Room A"
    floor INTEGER NOT NULL,
    room_number TEXT NOT NULL, -- e.g., "101"
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    purpose TEXT NOT NULL, -- e.g., 'multi-purpose', '1v1', 'briefing'
    picture_url TEXT, -- Link or filename
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- BOOKINGS (New)
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    room_id INTEGER NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
    occasion TEXT NOT NULL,          -- 'applicant_interrogation', 'discussion', 'lection', 'briefing'
    description TEXT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

-- Basic validation
CONSTRAINT valid_time_range CHECK (end_time > start_time),

-- CRITICAL: Prevents overlapping active bookings for the same room
CONSTRAINT no_time_overlap EXCLUDE USING gist (
        room_id WITH =,
        tstzrange(start_time, end_time, '[)') WITH &&
    ) WHERE (is_active)
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);

CREATE INDEX IF NOT EXISTS idx_bookings_room_time ON bookings (room_id, start_time, end_time);

INSERT INTO
    rooms (
        name,
        floor,
        room_number,
        capacity,
        purpose,
        picture_url
    )
VALUES (
        'Briefing Room Alpha',
        1,
        '101',
        10,
        'multi-purpose',
        '/images/room1.jpg'
    ),
    (
        'Discussion Room Beta',
        1,
        '102',
        8,
        'discussion',
        '/images/room2.jpg'
    ),
    (
        'Interrogation Room 1',
        2,
        '201',
        4,
        'interrogation',
        '/images/room3.jpg'
    ) ON CONFLICT DO NOTHING;