<%@ page language="java" contentType="application/json; charset=UTF-8"
         pageEncoding="UTF-8" isELIgnored="false" errorPage="erro.jsp" %>
<%@ page import="java.io.StringWriter" %>
<%@ page import="java.io.PrintWriter" %>
<%@ taglib uri="http://java.sun.com/jstl/core_rt" prefix="c" %>
<%@ taglib prefix="snk" uri="/WEB-INF/tld/sankhyaUtil.tld" %>
<%!
    private static String prefText(Object value) throws Exception {
        if (value == null) {
            return null;
        }
        if (value instanceof java.sql.Clob) {
            java.sql.Clob clob = (java.sql.Clob) value;
            long length = clob.length();
            if (length <= 0) {
                return "";
            }
            int size = length > 131072L ? 131072 : (int) length;
            return clob.getSubString(1, size);
        }
        String text = String.valueOf(value);
        if (text.indexOf("CLOB@") < 0 && text.indexOf("Clob@") < 0) {
            return text;
        }
        java.lang.reflect.Method lengthMethod = value.getClass().getMethod("length");
        long length = ((Number) lengthMethod.invoke(value)).longValue();
        if (length <= 0) {
            return "";
        }
        int size = length > 131072L ? 131072 : (int) length;
        java.lang.reflect.Method substring = value.getClass().getMethod("getSubString", long.class, int.class);
        Object content = substring.invoke(value, Long.valueOf(1L), Integer.valueOf(size));
        return content == null ? null : String.valueOf(content);
    }
%>
<%
    response.setHeader("Cache-Control", "no-store");
    String codusu = "";
    Object usuarioLogado = session.getAttribute("usuarioLogado");
    try {
        if (usuarioLogado instanceof br.com.sankhya.modelcore.auth.AuthenticationInfo) {
            Object userId = ((br.com.sankhya.modelcore.auth.AuthenticationInfo) usuarioLogado).getUserID();
            codusu = userId == null ? "" : userId.toString();
        } else if (usuarioLogado != null) {
            Object userId = usuarioLogado.getClass().getMethod("getUserID").invoke(usuarioLogado);
            codusu = userId == null ? "" : userId.toString();
        }
    } catch (Exception ignored) {
        // Algumas versões expõem o usuário autenticado apenas no contexto atual.
    }
    if (!codusu.matches("[0-9]+")) {
        try {
            br.com.sankhya.modelcore.auth.AuthenticationInfo auth =
                br.com.sankhya.modelcore.auth.AuthenticationInfo.getCurrent();
            Object userId = auth == null ? null : auth.getUserID();
            codusu = userId == null ? "" : userId.toString();
        } catch (Exception ignored) {
            codusu = "";
        }
    }
    if (!codusu.matches("[0-9]+")) {
        response.setStatus(401);
        out.print("{\"error\":\"SESSION_USER_UNAVAILABLE\"}");
        return;
    }
    pageContext.setAttribute("prefsAuthenticatedUser", codusu);
    try {
%>
<snk:query var="prefsResult">
    SELECT P.CODUSU, P.CONF
      FROM AD_APURACAOCONF P
     WHERE P.CODUSU = ${prefsAuthenticatedUser}
</snk:query>
<c:set var="prefsRowFound" value="${false}"/>
<c:forEach items="${prefsResult.rows}" var="prefRow" end="0">
    <c:set var="prefsRowFound" value="${true}"/>
    <c:set var="prefsConf" value="${prefRow.CONF}"/>
</c:forEach>
<%
        boolean exists = Boolean.TRUE.equals(pageContext.getAttribute("prefsRowFound"));
        String conf = prefText(pageContext.getAttribute("prefsConf"));
        StringWriter buffer = new StringWriter();
        PrintWriter json = new PrintWriter(buffer);
        json.print("{\"exists\":" + exists + ",\"codusu\":\"" + codusu + "\",\"conf\":");
        if (conf == null) {
            json.print("null");
        } else {
            json.print("\"");
            json.print(conf
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "\\r")
                .replace("\n", "\\n")
                .replace("\t", "\\t")
                .replace("\b", "\\b")
                .replace("\f", "\\f")
                .replace("\u2028", "\\u2028")
                .replace("\u2029", "\\u2029"));
            json.print("\"");
        }
        json.print("}");
        json.flush();
        out.print(buffer.toString());
    } catch (Exception error) {
        application.log("[facilita-apuracao] falha ao consultar AD_APURACAOCONF", error);
        response.setStatus(500);
        out.print("{\"error\":\"PREFERENCES_READ_FAILED\"}");
    }
%>
