"""Django file storage on Vercel Blob, used in production for admin uploads.

Vercel's servers don't keep files between requests, so images, brochures and videos uploaded
in the admin go to Vercel Blob instead. The database stores only the short blob pathname
(e.g. "products/bxd-900-AbC123.webp"); the public URL is built from the store id.

Turned on in settings when BLOB_READ_WRITE_TOKEN is set. Without it, files stay on local disk.
"""

import mimetypes
import os
import posixpath
from urllib.parse import quote
from urllib.request import urlopen

from django.core.files.base import ContentFile
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible
from vercel.blob import sync as blob

mimetypes.add_type("image/webp", ".webp")  # not known to Python on every OS


def _store_id(token: str) -> str:
    # Tokens look like vercel_blob_rw_<storeId>_<secret>.
    parts = token.split("_")
    if len(parts) < 5 or not parts[3]:
        raise ValueError("BLOB_READ_WRITE_TOKEN doesn't look like a Vercel Blob read-write token.")
    return parts[3].lower()


@deconstructible
class VercelBlobStorage(Storage):
    def __init__(self, token=None):
        self.token = token or os.environ.get("BLOB_READ_WRITE_TOKEN", "")
        self.base_url = f"https://{_store_id(self.token)}.public.blob.vercel-storage.com/"

    @staticmethod
    def _clean(name: str) -> str:
        return posixpath.normpath(name.replace("\\", "/")).lstrip("/")

    def _save(self, name, content):
        name = self._clean(name)
        content.seek(0)
        result = blob.put_blob(
            name,
            content.read(),
            access="public",
            content_type=getattr(content, "content_type", None) or mimetypes.guess_type(name)[0],
            add_random_suffix=True,             # never overwrite, and no clashes between uploads
            cache_control_max_age=60 * 60 * 24 * 365,
        )
        return result.pathname

    def get_available_name(self, name, max_length=None):
        # The random suffix added on upload already makes every name unique.
        return self._clean(name)

    def exists(self, name):
        try:
            blob.head_blob(self.url(name))
        except blob.BlobNotFoundError:
            return False
        return True

    def delete(self, name):
        if name:
            blob.delete_blob(self.url(name))

    def size(self, name):
        return blob.head_blob(self.url(name)).size

    def url(self, name):
        return self.base_url + quote(self._clean(name))

    def _open(self, name, mode="rb"):
        with urlopen(self.url(name)) as response:
            return ContentFile(response.read(), name=name)
