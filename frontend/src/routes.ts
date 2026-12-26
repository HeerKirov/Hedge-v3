import { RouteRecordRaw } from "vue-router"

export default <RouteRecordRaw[]>[
    {
        name: "Index",
        path: "/",
        component: () => import("@/views/Index.vue")
    },
    {
        name: "Init",
        path: "/init",
        component: () => import("@/views/Init/Init.vue")
    },
    {
        name: "Login",
        path: "/login",
        component: () => import("@/views/Login.vue")
    },
    {
        name: "Main",
        path: "/main",
        component: () => import("@/views/Main/Main.vue")
    },
    {
        name: "Preview",
        path: "/preview",
        component: () => import("@/views/Preview.vue")
    },
    {
        name: "Note",
        path: "/note",
        component: () => import("@/views/Note/Note.vue"),
        meta: {
            title: "便签"
        }
    },
    {
        name: "Setting",
        path: "/setting",
        redirect: {name: "Index", query: {routeName: "Setting"}}
    },
    {
        name: "Guide",
        path: "/guide",
        redirect: {name: "Index", query: {routeName: "Guide"}}
    },
    {
        name: "NotFound",
        path: "/:catchAll(.*)",
        component: () => import("@/views/NotFound.vue"),
        meta: {
            title: "无效页面"
        }
    }
]
