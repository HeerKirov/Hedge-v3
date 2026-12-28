import { RouteDefinition, GuardDefinition } from "@/modules/browser"
import { objects } from "@/utils/primitives";

export default {
    routes: <RouteDefinition[]>[
        {
            routeName: "Home",
            defaultTitle: "主页",
            component: () => import("./Home/Home.vue")
        },
        {
            routeName: "Illust",
            defaultTitle: "图库",
            component: () => import("./Illust/Illust.vue")
        },
        {
            routeName: "CollectionDetail",
            defaultTitle: "集合",
            component: () => import("./Illust/CollectionDetail.vue")
        },
        {
            routeName: "AssociateDetail",
            defaultTitle: "关联组",
            component: () => import("./Illust/AssociateDetail.vue")
        },
        {
            routeName: "Partition",
            defaultTitle: "时间分区",
            component: () => import("./Partition/Partition.vue")
        },
        {
            routeName: "PartitionDetail",
            defaultTitle: "时间分区详情",
            component: () => import("./Partition/PartitionDetail.vue")
        },
        {
            routeName: "Book",
            defaultTitle: "画集",
            component: () => import("./Book/Book.vue")
        },
        {
            routeName: "BookDetail",
            defaultTitle: "画集详情",
            component: () => import("./Book/BookDetail.vue")
        },
        {
            routeName: "Author",
            defaultTitle: "作者",
            component: () => import("./Author/AuthorList.vue")
        },
        {
            routeName: "AuthorCreate",
            defaultTitle: "新建作者",
            component: () => import("./Author/AuthorCreate.vue")
        },
        {
            routeName: "AuthorDetail",
            defaultTitle: "作者详情",
            component: () => import("./Author/AuthorDetail.vue")
        },
        {
            routeName: "Topic",
            defaultTitle: "主题",
            component: () => import("./Topic/TopicList.vue")
        },
        {
            routeName: "TopicCreate",
            defaultTitle: "新建主题",
            component: () => import("./Topic/TopicCreate.vue")
        },
        {
            routeName: "TopicDetail",
            defaultTitle: "主题详情",
            component: () => import("./Topic/TopicDetail.vue")
        },
        {
            routeName: "Tag",
            defaultTitle: "标签",
            component: () => import("./Tag/Tag.vue")
        },
        {
            routeName: "SourceData",
            defaultTitle: "来源数据",
            component: () => import("./SourceData/SourceData.vue")
        },
        {
            routeName: "Import",
            defaultTitle: "导入",
            component: () => import("./Import/Import.vue")
        },
        {
            routeName: "FindSimilar",
            defaultTitle: "相似项目",
            component: () => import("./FindSimilar/FindSimilarList.vue")
        },
        {
            routeName: "FindSimilarDetail",
            defaultTitle: "相似项详情",
            component: () => import("./FindSimilar/FindSimilarDetail.vue")
        },
        {
            routeName: "QuickFindDetail",
            defaultTitle: "快速查找",
            component: () => import("./FindSimilar/QuickFindDetail.vue")
        },
        {
            routeName: "Trash",
            defaultTitle: "已删除",
            component: () => import("./Trash/Trash.vue")
        },
        {
            routeName: "StagingPost",
            defaultTitle: "暂存区",
            component: () => import("./StagingPost/StagingPost.vue")
        },
        {
            routeName: "Folder",
            defaultTitle: "目录",
            component: () => import("./Folder/FolderList.vue")
        },
        {
            routeName: "FolderDetail",
            defaultTitle: "目录详情",
            component: () => import("./Folder/FolderDetail.vue")
        },
        {
            routeName: "Setting",
            defaultTitle: "偏好设置",
            singleton: true,
            component: () => import("@/views/Setting/Setting.vue")
        },
        {
            routeName: "Guide",
            defaultTitle: "向导",
            singleton: true,
            component: () => import("@/views/Guide/Guide.vue")
        },
        {
            routeName: "Note",
            defaultTitle: "便签",
            component: () => import("@/views/Note/Note.vue")
        }
    ],
    stackDefinitions: [
        ["Illust", "CollectionDetail"],
        ["Partition", "PartitionDetail"],
        ["Partition", "PartitionDetail", "CollectionDetail"],
        ["Book", "BookDetail"],
        ["Book", "BookDetail", "CollectionDetail"],
        ["Author", "AuthorDetail"],
        ["Topic", "TopicDetail"],
        ["FindSimilar", "FindSimilarDetail"],
        ["FindSimilar", "FindSimilarDetail", "CollectionDetail"],
        ["Folder", "FolderDetail"],
        ["Folder", "FolderDetail", "CollectionDetail"],
    ],
    guardDefinitions: <GuardDefinition[]>[
        {
            routeName: ["Illust", "Partition", "PartitionDetail"],
            beforeEnter(to, from) {
                if(from.params.query !== undefined && (to.routeName !== from.routeName || !objects.deepEquals(to.path, from.path)) && ["Illust", "Partition", "PartitionDetail"].includes(from.routeName)) {
                    return {...to, params: {...to.params, query: from.params.query}}
                }
            }
        },
        {
            routeName: ["Illust", "Book"],
            beforeEnter(to, _) {
                //initializer对query的更改已迁移至Guard进行。已经不能在页面内再重新设置query了，这会造成一次路由。在此处理使得路由跳转更加清晰
                if(to.initializer.tagName || to.initializer.authorName || to.initializer.topicName || to.initializer.source) {
                    //在这里处理initializer对query的更改。对于meta tag，将其简单地转换为DSL的一部分。
                    //FUTURE 当然这其实是有问题的，对于topic/tag，还应该使用地址去限制它们。
                    const query = [
                        to.initializer.tagName ? `$\`${to.initializer.tagName}\`` : undefined,
                        to.initializer.topicName ? `#\`${to.initializer.topicName}\`` : undefined,
                        to.initializer.authorName ? `@\`${to.initializer.authorName}\`` : undefined,
                        to.initializer.source ? `^SITE:${to.initializer.source.site} ^ID:${to.initializer.source.id}` : undefined
                    ].filter(i => i !== undefined).join(" ")
                    return {...to, params: {...to.params, query}}
                }
            }
        }
    ]
}