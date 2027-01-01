-- Preserve every existing package and booking snapshot; allow unspecified duration and group limits.
CREATE TABLE pretrip_packages_optional (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 kn TEXT NOT NULL DEFAULT '',
 tier TEXT NOT NULL DEFAULT '',
 description TEXT NOT NULL DEFAULT '',
 days INTEGER CHECK(days BETWEEN 1 AND 30),
 nights INTEGER CHECK(nights BETWEEN 0 AND 30 AND (days IS NULL OR nights <= days)),
 price INTEGER CHECK(price IS NULL OR price > 0),
 min_travellers INTEGER CHECK(min_travellers BETWEEN 1 AND 500),
 max_travellers INTEGER CHECK(max_travellers BETWEEN 1 AND 500 AND (min_travellers IS NULL OR max_travellers >= min_travellers)),
 departure_date TEXT NOT NULL DEFAULT '',
 pickup TEXT NOT NULL,
 dropoff TEXT NOT NULL,
 styles TEXT NOT NULL DEFAULT '[]',
 destinations TEXT NOT NULL,
 itinerary TEXT NOT NULL,
 vehicle TEXT NOT NULL,
 hotel TEXT NOT NULL,
 room_type TEXT NOT NULL,
 meals TEXT NOT NULL,
 inclusions TEXT NOT NULL,
 exclusions TEXT NOT NULL,
 terms TEXT NOT NULL,
 image TEXT NOT NULL DEFAULT '',
 active INTEGER NOT NULL DEFAULT 0
);
INSERT INTO pretrip_packages_optional SELECT * FROM pretrip_packages;
DROP TABLE pretrip_packages;
ALTER TABLE pretrip_packages_optional RENAME TO pretrip_packages;
