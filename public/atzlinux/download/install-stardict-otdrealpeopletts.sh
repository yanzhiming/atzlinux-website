#!/bin/bash
apt-get -y install wget
wget -c -O atzlinux-archive-keyring_lastest_all.deb https://www.atzlinux.com/atzlinux/pool/main/a/atzlinux-archive-keyring/atzlinux-archive-keyring_lastest_all.deb
apt-get -y install ./atzlinux-archive-keyring_lastest_all.deb
dpkg --add-architecture i386
apt-get update
apt-get -y install sudo
apt-get -y install stardict-otdrealpeopletts-atzlinux
