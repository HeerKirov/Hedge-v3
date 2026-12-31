package com.heerkirov.hedge.server.components.server.modules

import com.heerkirov.hedge.server.components.appdata.AppDataManager
import com.heerkirov.hedge.server.components.server.Modules
import com.heerkirov.hedge.server.dto.res.ErrorResult
import com.heerkirov.hedge.server.dto.res.WsResult
import com.heerkirov.hedge.server.exceptions.*
import io.javalin.Javalin
import io.javalin.http.Context
import io.javalin.http.HandlerType
import io.javalin.websocket.WsConfig

/**
 * 登录认证模块。
 * 使用before handler拦截所有需要认证的API，验证其token，检验token是否能访问目标API，然后放通。
 */
class Authentication(private val baseToken: String, private val appdata: AppDataManager) : Modules {
    private val prefixBearer = "bearer "

    override fun handle(javalin: Javalin) {
        javalin.before("/api/*", ::authenticate)
            .before("/app/*", ::authenticate)
            .before("/archives/*", ::authenticateArchive)
            .before("/archives-for-local/*", ::authenticateArchive)
            .wsBefore("/websocket", ::wsAuthenticate)
    }

    private fun authenticate(ctx: Context) {
        //对于OPTIONS method放行
        if(ctx.method() == HandlerType.OPTIONS) return
        val userToken = readBearerToken(ctx.header("Authorization")) ?: throw be(NoToken)
        if(!tokenMatches(userToken)) throw be(TokenWrong)
    }

    /**
     * 静态文件既可能由客户端带 Authorization 访问，也可能由 video 标签带 query token 访问。
     */
    private fun authenticateArchive(ctx: Context) {
        if(ctx.method() == HandlerType.OPTIONS) return
        val headerToken = readBearerToken(ctx.header("Authorization"))
        val queryToken = ctx.queryParam("access_token")
        val userToken = headerToken ?: queryToken ?: throw be(NoToken)
        if(!tokenMatches(userToken)) throw be(TokenWrong)
    }

    private fun wsAuthenticate(ws: WsConfig) {
        ws.onConnect {
            val token = it.queryParam("access_token")
            if(token == null) {
                it.send(WsResult("ERROR", ErrorResult(NoToken)))
                it.closeSession()
            }else if(!tokenMatches(token)) {
                it.send(WsResult("ERROR", ErrorResult(TokenWrong)))
                it.closeSession()
            }
        }
    }

    private fun readBearerToken(header: String?): String? {
        if(header == null || header.length <= prefixBearer.length) return null
        if(header.substring(0, prefixBearer.length).lowercase() != prefixBearer) return null
        return header.substring(prefixBearer.length)
    }

    private fun tokenMatches(userToken: String): Boolean {
        if(baseToken == userToken) return true
        val customToken = try {
            appdata.setting.server.token
        }catch (_: RuntimeException) {
            //未初始化时自定义 token 尚不可读，只接受启动 token。
            null
        }
        return customToken != null && customToken == userToken
    }
}
