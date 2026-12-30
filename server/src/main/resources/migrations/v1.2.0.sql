-- 缩略图和示意图不再固定为 jpg，按记录保存实际扩展名。已有文件全部是 jpg。
ALTER TABLE file_db.file ADD COLUMN thumbnail_extension VARCHAR(8) NOT NULL DEFAULT 'jpg';
ALTER TABLE file_db.file ADD COLUMN sample_extension VARCHAR(8) NOT NULL DEFAULT 'jpg';
