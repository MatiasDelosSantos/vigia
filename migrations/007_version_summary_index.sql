-- Índice que cubre las lecturas de resumen de versiones (maintenanceOf, recentVersions) sin tocar la tabla.
-- En producción se crea con CONCURRENTLY; acá IF NOT EXISTS para instalaciones nuevas.
CREATE INDEX IF NOT EXISTS package_version_summary ON package_version (entity_id, published_at DESC) INCLUDE (prerelease, withdrawn, version);
-- Lo reemplaza: misma clave inicial, sin columnas incluidas.
DROP INDEX IF EXISTS package_version_recent;
