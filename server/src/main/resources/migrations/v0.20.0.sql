-- 文件新增播放类型。迁移时不能回读原文件，只按扩展名推导：
-- jpg/jpeg、png、webp 以及其余格式记为静态；gif 记为动态；mp4、webm、ogv 记为视频。
-- {0=STATIC静态图片, 1=DYNAMIC动态图片, 2=VIDEO视频}
ALTER TABLE file_db.file ADD COLUMN play_type TINYINT NOT NULL DEFAULT 0;

UPDATE file_db.file SET play_type = 1 WHERE lower(extension) = 'gif';
UPDATE file_db.file SET play_type = 2 WHERE lower(extension) IN ('mp4', 'webm', 'ogv');
