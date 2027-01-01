ALTER TABLE pretrip_packages ADD COLUMN group_prices TEXT NOT NULL DEFAULT '[]';
CREATE TABLE trip_categories (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL COLLATE NOCASE UNIQUE,
 kn TEXT NOT NULL DEFAULT '',
 image TEXT NOT NULL DEFAULT '',
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);
INSERT INTO trip_categories(id,name,kn,image,active) VALUES
 ('family-trip','Family Trip','ಕುಟುಂಬ ಪ್ರವಾಸ','/photos/mysore-palace.webp',1),
 ('couple-trip','Couple Trip','ದಂಪತಿ ಪ್ರವಾಸ','/photos/gokarna.webp',1),
 ('friends-trip','Friends Trip','ಸ್ನೇಹಿತರ ಪ್ರವಾಸ','/photos/dandeli.webp',1),
 ('pilgrimage-trip','Pilgrimage Trip','ತೀರ್ಥಯಾತ್ರೆ','/photos/murudeshwar.webp',1),
 ('school-college-trip','School & College Trip','ಶಾಲಾ ಮತ್ತು ಕಾಲೇಜು ಪ್ರವಾಸ','/photos/hampi.webp',1);
