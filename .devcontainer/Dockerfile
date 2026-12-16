# Use the base image that devcontainer.json specifies
FROM node:26-trixie
ENV NG_FORCE_TTY=false

# Install git
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends git

# Set the working directory inside the container
WORKDIR /workspaces/typescript-hello
