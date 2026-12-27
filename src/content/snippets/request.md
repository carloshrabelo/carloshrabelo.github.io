---
section: utils
order: 4
title:
  pt: "request"
  en: "request"
about:
  pt: "O fetch com o tipo da resposta e erro de verdade: o fetch não rejeita num 404 ou 500, então sem isso o TanStack Query trataria o corpo de erro como dado, e um rollback otimista nunca rodaria. Lança um HttpError com o status e o corpo, devolve undefined numa resposta sem corpo (204) e põe o Content-Type JSON quando o body é uma string (FormData define o próprio). Os hooks dos snippets de TanStack usam este."
  en: "fetch with the response type and real errors: fetch doesn't reject on a 404 or 500, so without this TanStack Query would treat an error body as data, and an optimistic rollback would never run. It throws an HttpError with the status and the body, returns undefined for a response with no body (204) and sets the JSON Content-Type when the body is a string (FormData sets its own). The TanStack snippets' hooks use this one."
tags: [TypeScript, Vitest]
---

**`request.ts`**

```ts
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown
  ) {
    super(`HTTP ${status}`)
    this.name = "HttpError"
  }
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return text // an error page in HTML or plain text
  }
}

/** fetch that resolves to the typed body and rejects on HTTP errors. */
export async function request<T>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers)
  // Only for JSON strings: FormData and Blob set their own type (and boundary).
  if (typeof init.body === "string" && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json")

  const response = await fetch(url, { ...init, headers })
  const text = await response.text()
  const body = text ? parse(text) : undefined

  if (!response.ok) throw new HttpError(response.status, body)
  return body as T
}
```

<details class="tests">
<summary><code>request.test.ts</code></summary>

```ts
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { server } from "./setupTests"
import { HttpError, request } from "./request"

describe("request", () => {
  it("resolves to the typed body", async () => {
    server.use(http.get("/api/ping", () => HttpResponse.json({ ok: true })))
    const body = await request<{ ok: boolean }>("/api/ping")
    expect(body.ok).toBe(true)
  })

  it("rejects with the status and the body on an HTTP error", async () => {
    server.use(
      http.get("/api/ping", () =>
        HttpResponse.json({ message: "Nope" }, { status: 422 })
      )
    )
    const error = await request("/api/ping").catch((e: unknown) => e)
    expect(error).toBeInstanceOf(HttpError)
    expect(error).toMatchObject({ status: 422, body: { message: "Nope" } })
  })

  it("resolves to undefined when there is no body", async () => {
    server.use(
      http.delete("/api/users/1", () => new HttpResponse(null, { status: 204 }))
    )
    expect(await request("/api/users/1", { method: "DELETE" })).toBeUndefined()
  })

  it("sends JSON bodies with the JSON Content-Type", async () => {
    let contentType: string | null = null
    server.use(
      http.post("/api/users", ({ request: req }) => {
        contentType = req.headers.get("Content-Type")
        return HttpResponse.json({ id: "1" }, { status: 201 })
      })
    )
    await request("/api/users", {
      method: "POST",
      body: JSON.stringify({ name: "Ana" }),
    })
    expect(contentType).toBe("application/json")
  })

  it("leaves FormData to set its own Content-Type", async () => {
    let contentType: string | null = null
    server.use(
      http.post("/api/upload", ({ request: req }) => {
        contentType = req.headers.get("Content-Type")
        return new HttpResponse(null, { status: 204 })
      })
    )
    const body = new FormData()
    body.append("file", new Blob(["hi"]), "hi.txt")
    await request("/api/upload", { method: "POST", body })
    expect(contentType).toMatch(/^multipart\/form-data; boundary=/)
  })
})
```

</details>
