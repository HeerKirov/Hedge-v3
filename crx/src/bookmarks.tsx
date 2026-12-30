import React from "react"
import ReactDOM from "react-dom/client"
import { BookmarkManager } from "@/views/bookmarks/BookmarkManager"
import { GlobalStyle } from "@/styles"

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <GlobalStyle/>
        <BookmarkManager/>
    </React.StrictMode>
)
