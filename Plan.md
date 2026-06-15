## Encoding
```
 Endpoint: POST /encode
 ```
 returns: 
 - 201 Created
 - 400 Bad Request when the url field is missing, empty, or not a valid URL


**Encode:**
```
Long URL -> generate random string hash with nanoid -> Store URL -> Return short URL
```    

## Decoding

```
 Endpoint: GET /decode
 ```
 returns: 
 - 200 OK on success with the original URL in the body
 - 404 Not Found when the code is validly formatted but was never issued
 - 400 Bad Request when the input is malformed 
 - 500 Internal Server Error as a catch-all for unexpected failures

**Decode:**
```
Short URL -> Read Store urls[hash] -> long URL
``` 