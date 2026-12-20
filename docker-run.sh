docker run -d --privileged --restart unless-stopped -p 80:80 -v $(pwd)/config:/usr/src/app/config -it --name tonanlage --init jjj120/remote-mixer
