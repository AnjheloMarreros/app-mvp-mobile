import os
import threading
from typing import Optional

GCS_BUCKET_NAME = os.environ.get("GCS_BUCKET_NAME", "").strip()
GCS_DB_BLOB_NAME = os.environ.get("GCS_DB_BLOB_NAME", "app.db").strip()

_sync_lock = threading.Lock()
_storage_client = None


def is_gcs_enabled() -> bool:
    """Retorna True si el backend está configurado para persistir SQLite en un Bucket de GCS."""
    return bool(GCS_BUCKET_NAME)


def _get_bucket():
    """Obtiene el objeto Bucket usando Application Default Credentials de Cloud Run."""
    global _storage_client
    from google.cloud import storage

    if _storage_client is None:
        _storage_client = storage.Client()
    return _storage_client.bucket(GCS_BUCKET_NAME)


def download_db_from_gcs(local_db_path: str) -> bool:
    """
    Descarga la base de datos desde GCS al iniciar el contenedor.
    Retorna True si existía y se descargó; False si no existe aún o GCS está desactivado.
    """
    if not is_gcs_enabled():
        return False

    with _sync_lock:
        try:
            bucket = _get_bucket()
            blob = bucket.blob(GCS_DB_BLOB_NAME)
            if not blob.exists():
                print(f"[GCS] No existe '{GCS_DB_BLOB_NAME}' en gs://{GCS_BUCKET_NAME}. Se inicializará una BD nueva.")
                return False

            os.makedirs(os.path.dirname(local_db_path), exist_ok=True)
            blob.download_to_filename(local_db_path)
            print(f"[GCS] Base de datos descargada desde gs://{GCS_BUCKET_NAME}/{GCS_DB_BLOB_NAME}")
            return True
        except Exception as exc:
            print(f"[GCS] Error descargando BD desde GCS: {exc}")
            return False


def upload_db_to_gcs(local_db_path: str) -> bool:
    """
    Respalda el archivo SQLite local hacia el Bucket de GCS tras escrituras exitosas.
    """
    if not is_gcs_enabled() or not os.path.exists(local_db_path):
        return False

    with _sync_lock:
        try:
            bucket = _get_bucket()
            blob = bucket.blob(GCS_DB_BLOB_NAME)
            blob.upload_from_filename(local_db_path)
            return True
        except Exception as exc:
            print(f"[GCS] Error subiendo BD a GCS: {exc}")
            return False
