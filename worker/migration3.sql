-- 2026-12-28: إعفاء يدوي من ربط جوجل (للإدارة)
ALTER TABLE users ADD COLUMN google_exempt INTEGER NOT NULL DEFAULT 0;
