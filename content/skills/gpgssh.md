---
title: 使用 GPG ssh 公钥登录服务器
description: 介绍为 GPG 密钥生成 SSH 认证子钥并配置 gpg-agent，用 GPG ssh 公钥登录服务器。
category: GPG 与加密
icon: fa-solid fa-key
order: 30
---

GPG 密钥对，也可以用于 ssh 登录远程服务器。实现此功能的相关步骤如下，供参考：

1. 生成具备 SSH 认证功能的子钥

   具体请查阅[相关文档](https://blog.ddosolitary.org/posts/use-the-ssh-feature-of-gpg-agent/)，关键点是用于 ssh 登录认证的子钥，需要有身份验证功能。
   这种类型的子钥，需要用 --expert 专家模式才能够生成。
   例如：`gpg --expert --edit-key atzlinux@yeah.net`

   ```text
   gpg> addkey
   请选择您要使用的密钥类型：
      (3) DSA（仅用于签名）
      (4) RSA（仅用于签名）
      (5) ElGamal（仅用于加密）
      (6) RSA（仅用于加密）
      (7) DSA（自定义用途）
      (8) RSA（自定义用途）
     (10) ECC（仅用于签名）
     (11) ECC（自定义用途）
     (12) ECC（仅用于加密）
     (13) 现存的密钥
     您的选择是？ 8

   RSA 密钥的可实现的功能： 签名（Sign） 加密（Encrypt） 身份验证（Authenticate） 
   目前启用的功能： 签名（Sign） 加密（Encrypt） 

      (S) 签名功能开关
      (E) 加密功能开关
      (A) 身份验证功能开关
      (Q) 已完成
   ```

   在这里选择 **A**

2. 安装命令行 gpg 密码输入软件包：`apt -y install pinentry-tty pinentry-curses`
3. 修改 `~/.bashrc`，增加如下几行：

   ```bash
   export GPG_TTY=$(tty)
   if [[ -n "$SSH_CONNECTION" ]] ;then
       export PINENTRY_USER_DATA="USE_CURSES=1"
   fi
   gpg-connect-agent updatestartuptty /bye >/dev/null

   unset SSH_AGENT_PID
   if [ "${gnupg_SSH_AUTH_SOCK_by:-0}" -ne $$ ]; then
     export SSH_AUTH_SOCK="$(gpgconf --list-dirs agent-ssh-socket)"
   fi
   ```

4. 修改 `~/.gnupg/gpg.conf`，增加如下一行：`pinentry-mode loopback`
5. 修改 `~/.gnupg/gpg-agent.conf`，增加如下几行：

   ```ini
   enable-ssh-support
   allow-loopback-pinentry
   disable-scdaemon
   ```

6. 修改 `~/.gnupg/sshcontrol`

   将生成的具备认证功能 [A] 的“子钥 keygrip”加入该文件。

   `gpg --list-keys --with-keygrip atzlinux@yeah.net`

   ```text
   sub   rsa4096 2020-06-05 [A] [有效至：2021-06-05]
         Keygrip = D9160EA08492B604A0DFEB0922104A9B9CDFB47E
   ```

7. 将 gpg 公钥导出,放入远程机器的 `~/.ssh/authorized_keys`

   运行 `ssh-add -L` 或者 `gpg --export-ssh-key user-id` 命令，将会生成 ssh 远程登录公钥。

   相关信息,请参阅: <https://wiki.archlinux.org/index.php/GnuPG#SSH_agent>

8. 使用主钥方式

   使用 GPG 的主钥，也可以设置认证功能，用于 ssh 登录服务器。
   `gpg --edit-key 主钥 keyid` 进入 gpg 交互式提示符后，使用 `change-usage` 修改添加 `(A) 身份验证功能开关`，其余步骤和使用子钥一样。

   指定导出某个子钥或主钥的 ssh 公钥，可以在 keyid 后加感叹号实现，如：`gpg --export-ssh-key 0xC7909957!`

9. 使用 GPG ssh 公钥的优点

   - 提升私钥安全性

     普通的 ssh 公钥登录，生成的私钥文件：直接存放在用户目录的 .ssh 目录下；私钥文件名默认是固定的 id_rsa、id_dsa 等；很多私钥文件没有设置密码；甚至为了方便，直接上传到了网络存储，这样导致 ssh 的私钥文件，相对容易被窃取。

     使用 GPG ssh 公钥，其私钥使用 gpg 的方式统一管理。必须使用 gpg --export-secret-keys 或 --export-secret-subkeys 命令才能够将私钥导出，必须输入私钥密码。极大的增加了私钥文件被窃取的难度。

   - 简化开通服务器登录权限步骤

     如果一个 gpg key 配置了 ssh 认证功能，并将 key 上传到了 key server，那么其它人就可以通过 key id 搜索下载这个 key，并用 --export-ssh-key 命令将该 key 的 GPG ssh 公钥导出。
     导出的 GPG ssh 公钥，可以直接放到服务器用户目录的 .ssh/authorized_keys 文件里面，这样就可以更加方便的让对方直接登录服务器，少了一次人工向对方索取 ssh 公钥的步骤，更加便捷。

   - 统一管理

     将登录服务器的 ssh 公钥和邮件签名、加密、deb 打包签名、git 提交签名等相关工作，统一用一个 gpg id 管理起来，可以提升工作效率。

注：其它相关影响

设置 GPG ssh 公钥方式后，由于修改了密码输入方式为 loopback，会影响到部分程序使用 GPG 时的密码输入。需要手工指定 pinentry-mode 为 ask。
